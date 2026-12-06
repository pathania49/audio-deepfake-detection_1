import os, tempfile, time
import numpy as np, librosa, torch
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from model import load_model, to_mel, SR, N

app = FastAPI(title="Audio Deepfake Detector")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

ALLOWED = (".wav", ".mp3", ".flac", ".m4a", ".ogg")
MAX_BYTES = 10 * 1024 * 1024
HOP = 2 * SR              # a new 4-second window every 2 seconds
LO, HI = 0.35, 0.65       # recalibrate after retraining
MAX_GAP = 0.4             # models further apart than this -> inconclusive

cnn = load_model("model_v2.pt")

@torch.no_grad()
def cnn_probs(wins):
    x = torch.from_numpy(np.stack([to_mel(w) for w in wins])).unsqueeze(1)
    return torch.softmax(cnn(x), 1)[:, 1].numpy()

# Each detector takes a list of 4 s waveforms and returns P(fake) for each.
DETECTORS = {"CNN (log-mel)": cnn_probs}
if os.path.exists("head_w2v.pt"):                      # optional second model
    from w2v import Detector
    DETECTORS["wav2vec2 + head"] = Detector("head_w2v.pt")

def make_windows(y):
    if len(y) < N:
        return [(0.0, np.tile(y, int(np.ceil(N / len(y))))[:N])]
    starts = list(range(0, len(y) - N + 1, HOP))
    if starts[-1] + N < len(y):
        starts.append(len(y) - N)
    return [(s / SR, y[s:s + N]) for s in starts]

@app.get("/")
def root():
    return {"message": "Audio Deepfake Detector API. See /docs"}

@app.get("/health")
def health():
    return {"status": "ok", "models": list(DETECTORS)}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    t0 = time.time()
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED:
        raise HTTPException(400, f"Unsupported file type. Use: {', '.join(ALLOWED)}")
    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File too large (max 10 MB)")

    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        tmp.write(data)
    try:
        y, _ = librosa.load(tmp.name, sr=SR, mono=True, duration=30)
    except Exception:
        raise HTTPException(422, "Could not read this audio file")
    finally:
        os.remove(tmp.name)
    if len(y) < SR // 2:
        raise HTTPException(400, "Audio is too short (need at least 0.5 seconds)")

    duration = len(y) / SR
    wins = make_windows(y)
    waves = [w for _, w in wins]
    per_model = {name: np.asarray(fn(waves)) for name, fn in DETECTORS.items()}
    ensemble = np.mean(list(per_model.values()), axis=0)
    p = float(ensemble.mean())

    means = [float(v.mean()) for v in per_model.values()]
    disagree = len(means) > 1 and max(means) - min(means) > MAX_GAP
    if disagree or LO <= p <= HI:
        verdict = "uncertain"
    else:
        verdict = "likely_fake" if p > HI else "likely_real"

    starts = [s for s, _ in wins]
    segments = [{"start": round(s, 1), "end": round(min(s + N / SR, duration), 1),
                 "p": round(float(q), 3)} for s, q in zip(starts, ensemble)]
    return {
        "verdict": verdict,
        "fake_probability": round(p, 3),
        "duration_sec": round(duration, 1),
        "segments": segments,
        "models": [{"name": n, "p": round(float(v.mean()), 3)} for n, v in per_model.items()],
        "models_disagree": bool(disagree),
        "elapsed_ms": int((time.time() - t0) * 1000),
    }

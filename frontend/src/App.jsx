import { useEffect, useRef, useState } from "react";
import Timeline, { fmt } from "./Timeline";
import Accuracy from "./Accuracy";
import { startRecording } from "./recorder";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
const ALLOWED = [".wav", ".mp3", ".flac", ".m4a", ".ogg"];
const MAX = 10 * 1024 * 1024;

const VERDICT = {
  likely_real: { title: "Likely genuine", line: "No strong signs of synthetic speech were found." },
  uncertain: { title: "Inconclusive", line: "The evidence is mixed. Treat this result with caution." },
  likely_fake: { title: "Likely synthetic", line: "Parts of this audio resemble synthetic speech." },
};

export default function App() {
  const [page, setPage] = useState("analyze");
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | done | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [rec, setRec] = useState(null);
  const [secs, setSecs] = useState(0);
  const [time, setTime] = useState(0);
  const [drag, setDrag] = useState(false);
  const audio = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    if (!rec) return;
    setSecs(0);
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [rec]);

  function fail(msg) {
    setError(msg);
    setStatus("error");
  }

  async function analyze(f) {
    if (!f) return;
    const ext = "." + f.name.split(".").pop().toLowerCase();
    if (!ALLOWED.includes(ext)) return fail(`Use one of these formats: ${ALLOWED.join(", ")}.`);
    if (f.size > MAX) return fail("This file is over 10 MB. Try a shorter clip.");

    if (url) URL.revokeObjectURL(url);
    setFile(f); setUrl(URL.createObjectURL(f));
    setResult(null); setError(""); setTime(0);
    setStatus("loading");
    try {
      const body = new FormData();
      body.append("file", f);
      const [res] = await Promise.all([
        fetch(`${API}/predict`, { method: "POST", body }),
        new Promise((r) => setTimeout(r, 700)), // keep the loader visible
      ]);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "The server could not analyze this file.");
      setResult(data);
      setStatus("done");
    } catch (e) {
      fail(e instanceof TypeError
        ? "Can't reach the server. Start the backend and try again."
        : e.message);
    }
  }

  async function toggleRecord() {
    if (rec) {
      rec.stop();
      try {
        const wav = await rec.done;
        setRec(null);
        analyze(wav);
      } catch {
        setRec(null);
        fail("The recording could not be processed. Try again.");
      }
      return;
    }
    try {
      setRec(await startRecording());
    } catch {
      fail("Microphone access was blocked. Allow it in your browser settings and try again.");
    }
  }

  function seek(t) {
    if (!audio.current) return;
    audio.current.currentTime = t;
    audio.current.play();
  }

  function saveReport() {
    const report = { file: file?.name, analyzed_at: new Date().toISOString(), ...result };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
    a.download = "deepfake-report.json";
    a.click();
  }

  const v = result && VERDICT[result.verdict];
  const notes = [];
  if (result) {
    if (result.duration_sec < 4) notes.push("The clip is shorter than four seconds, so the result is less reliable.");
    if (result.models_disagree) notes.push("The models disagree, so the verdict is marked inconclusive.");
    notes.push("Noise, phone microphones and heavy compression can make real speech look synthetic.");
  }

  const btn = "rounded-sm border border-ink px-4 py-1.5 transition-colors hover:bg-ink hover:text-paper";

  return (
    <div className="mx-auto max-w-[44rem] px-6 pb-20">
      <header className="no-print flex items-baseline justify-between border-b border-line py-5">
        <span className="text-xl font-semibold">Deepfake detector</span>
        <nav className="flex gap-6">
          {[["analyze", "Analyze"], ["accuracy", "Accuracy"]].map(([id, label]) => (
            <button key={id} onClick={() => setPage(id)}
              className={`border-b-2 pb-0.5 ${page === id ? "border-crimson" : "border-transparent text-mute"}`}>
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="pt-12">
        {page === "accuracy" ? <Accuracy /> : (
          <>
            <h1 className="text-5xl font-medium leading-[1.1]">Is this voice real?</h1>
            <p className="mt-4 max-w-[34rem] text-mute">
              Upload a recording or speak into your microphone. You will see which moments sound
              synthetic, not just a single score.
            </p>

            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); analyze(e.dataTransfer.files[0]); }}
              className={`no-print mt-8 rounded-sm border px-6 py-10 text-center transition-colors
                ${drag ? "border-crimson bg-wash" : "border-line"}`}
            >
              {rec ? (
                <p className="flex items-center justify-center gap-3">
                  <span className="rec-dot inline-block size-3 rounded-full bg-crimson" />
                  Recording {fmt(secs)}
                </p>
              ) : (
                <p>Drop an audio file here</p>
              )}
              <div className="mt-5 flex justify-center gap-3">
                {!rec && <button className={btn} onClick={() => input.current.click()}>Choose file</button>}
                <button
                  onClick={toggleRecord}
                  className={rec ? "rounded-sm bg-crimson px-4 py-1.5 text-white" : `${btn} border-crimson text-crimson hover:bg-crimson hover:text-white`}
                >
                  {rec ? "Stop and analyze" : "Record"}
                </button>
              </div>
              <p className="mt-4 text-sm text-mute">WAV, MP3, FLAC, M4A or OGG, up to 10 MB.</p>
              <input ref={input} type="file" accept="audio/*" className="hidden"
                onChange={(e) => { analyze(e.target.files[0]); e.target.value = ""; }} />
            </div>

            {status === "loading" && (
              <div className="mt-8">
                <div className="sweep h-px bg-line" />
                <p className="mt-3 text-mute">Analyzing {file?.name}...</p>
              </div>
            )}

            {status === "error" && (
              <p role="alert" className="mt-8 border-l-2 border-crimson pl-4 text-crimson">{error}</p>
            )}

            {status === "done" && result && (
              <section className="mt-12">
                <p className="hidden text-sm text-mute print:block">
                  {file?.name}, analyzed {new Date().toLocaleString()}
                </p>
                <h2 className="text-4xl font-medium text-crimson">{v.title}</h2>
                <p className="mt-1">{v.line}</p>
                <p className="mt-1 text-mute">
                  Overall synthetic score: {Math.round(result.fake_probability * 100)}%
                </p>

                <div className="mt-8">
                  <Timeline segments={result.segments} duration={result.duration_sec}
                    time={time} onSeek={seek} />
                </div>
                <audio ref={audio} src={url} controls className="no-print mt-4 w-full"
                  onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} />

                <h3 className="mt-10 text-xl font-semibold">By model</h3>
                <ul className="mt-2">
                  {result.models.map((m) => (
                    <li key={m.name} className="flex items-center gap-4 border-b border-line py-2">
                      <span className="w-48 shrink-0">{m.name}</span>
                      <span className="h-1 flex-1 bg-line">
                        <span className="block h-full bg-crimson" style={{ width: `${m.p * 100}%` }} />
                      </span>
                      <span className="w-12 text-right">{Math.round(m.p * 100)}%</span>
                    </li>
                  ))}
                </ul>

                <ul className="mt-8 space-y-1 text-mute">
                  {notes.map((n) => <li key={n}>{n}</li>)}
                </ul>

                <div className="no-print mt-8 flex gap-3">
                  <button className={btn} onClick={saveReport}>Save report</button>
                  <button className={btn} onClick={() => window.print()}>Print or save as PDF</button>
                </div>
                <p className="mt-6 text-sm text-mute">
                  Analyzed in {result.elapsed_ms} ms using {result.models.length} model
                  {result.models.length > 1 ? "s" : ""}.
                </p>
              </section>
            )}

            <p className="mt-16 text-sm text-mute">
              This is a research demo and not proof. It was trained on studio-quality 2019 data and
              can misjudge phone, noisy or compressed recordings.
            </p>
          </>
        )}
      </main>
    </div>
  );
}

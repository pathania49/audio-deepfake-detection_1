# Audio Deepfake Detector

Upload or record a voice clip and see which moments sound synthetic.
React + Vite + Tailwind frontend, FastAPI backend, PyTorch models.

## Run it
Backend:
    cd backend
    python -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    python -m uvicorn main:app --reload

Frontend:
    cd frontend
    cp .env.example .env
    npm install
    npm run dev

## Results (ASVspoof 2019 LA)
| Model | Dev EER | Test EER |
|---|---|---|
| CNN, log-mel, baseline | 2.47% | 9.53% |
| CNN, deeper, augmentation | 2.07% | 8.25% |

## Limitations
Trained on studio-quality 2019 data. Phone, noisy or compressed audio
can be misjudged. A score is evidence, not proof.
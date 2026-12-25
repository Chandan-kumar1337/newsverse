# NEWSVERSE
Needs Python 3.11+. Copy `BiGRU.keras` and `tokenizer.pkl` into `Artifacts/`, then:

    python -m venv .venv
    .venv\Scripts\activate        # macOS/Linux: source .venv/bin/activate
    pip install -r requirements.txt
    uvicorn main:app --reload

Open http://127.0.0.1:8000

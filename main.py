from contextlib import asynccontextmanager
from pathlib import Path
import pickle

import warnings
warnings.filterwarnings("ignore")

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from keras.models import load_model
from pydantic import BaseModel, Field
from tensorflow.keras.preprocessing.sequence import pad_sequences


"""
1. Constants (must match model.ipynb)
"""
BASE_DIR = Path(__file__).parent
MODEL_PATH = BASE_DIR / "Artifacts" / "BiGRU.keras"
TOKENIZER_PATH = BASE_DIR / "Artifacts" / "tokenizer.pkl"
STATIC_DIR = BASE_DIR / "static"

MAX_SEQUENCE_LENGTH = 50

# Order matters: 0, 1, 2, 3
NEWS_LABELS = ["World", "Sports", "Business", "Sci/Tech"]


"""
2. Preprocess the incoming text
In the notebook, the raw text went straight into the Keras Tokenizer,
which already lowercases and removes punctuation. So we only tidy spaces.
"""
def preprocess_text(text: str) -> str:
    return " ".join(text.split())


"""
3. Request and Response Schemas
"""
class TextInput(BaseModel):
    news: str = Field(
        ...,
        min_length=1,
        max_length=20000,
        description="The news text or article to classify",
        json_schema_extra={"example": "Global stock markets rallied on Friday as oil prices fell and major companies reported strong quarterly earnings"},
    )


class PredictionResponse(BaseModel):
    news: str
    predicted_category: str
    confidence: float
    all_probabilities: dict[str, float]


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    tokenizer_loaded: bool


"""
4. Model Loading and Lifespan Management
Load the model and tokenizer once, when the server starts.
"""
dl_model = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Loading the model and tokenizer...")
    try:
        dl_model["BiGRU"] = load_model(MODEL_PATH)
        with open(TOKENIZER_PATH, "rb") as file:
            dl_model["Tokenizer"] = pickle.load(file)
        print("Model and tokenizer loaded successfully.")
    except Exception as error:  # server still starts; /health reports it
        print(f"Could not load files from Artifacts/: {error}")

    yield  # server runs and waits for requests here

    dl_model.clear()  # free memory on shutdown


"""
5. App, CORS and static files
"""
app = FastAPI(title="NEWSVERSE", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


"""
6. API Endpoints
"""
@app.get("/", include_in_schema=False)
def serve_ui():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/health", response_model=HealthResponse)
def health_check():
    return HealthResponse(status="Server is running", model_loaded="BiGRU" in dl_model, tokenizer_loaded="Tokenizer" in dl_model)


@app.post("/predict", response_model=PredictionResponse)
def predict_category(text_input: TextInput):
    """Clean, tokenize, pad, predict, and return all four probabilities."""
    model = dl_model.get("BiGRU")
    tokenizer = dl_model.get("Tokenizer")

    if model is None or tokenizer is None:
        raise HTTPException(status_code=503, detail="Model is not loaded yet.")

    cleaned_text = preprocess_text(text_input.news)
    if not cleaned_text:
        raise HTTPException(status_code=422, detail="Please enter some text.")

    sequence = tokenizer.texts_to_sequences([cleaned_text])
    padded = pad_sequences(
        sequence,
        maxlen=MAX_SEQUENCE_LENGTH,
        padding="post",
        truncating="post",
    )

    probabilities = model.predict(padded, verbose=0)[0]
    top_index = int(np.argmax(probabilities))

    return PredictionResponse(
        news=text_input.news,
        predicted_category=NEWS_LABELS[top_index],
        confidence=float(probabilities[top_index]),
        all_probabilities={
            label: float(p) for label, p in zip(NEWS_LABELS, probabilities)
        },
    )

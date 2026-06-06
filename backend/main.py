import json
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from recommender import PerfumeRecommender


BASE_DIR = Path(__file__).resolve().parent
PROCESSED_DATASET_PATH = BASE_DIR / "dataset" / "processed" / "fragrantica_cleaned.csv"
RAW_DATASET_PATH = BASE_DIR / "dataset" / "raw" / "fragrantica.csv"
DATASET_PATH = PROCESSED_DATASET_PATH if PROCESSED_DATASET_PATH.exists() else RAW_DATASET_PATH
METRICS_PATH = BASE_DIR / "dataset" / "metrics.json"

app = FastAPI(
    title="SelarasWangi API",
    description="API rekomendasi parfum berbasis TF-IDF dan Cosine Similarity.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

recommender = PerfumeRecommender(DATASET_PATH)


class RecommendationRequest(BaseModel):
    input_type: Literal["perfume", "aroma"] = "perfume"
    perfume_name: str | None = None
    aroma_query: str | None = None
    top_n: int = Field(default=10, ge=5, le=20)
    min_rating: float = Field(default=0.0, ge=0.0, le=5.0)
    min_year: int = 1900
    max_year: int = 2026
    preferred_gender: Literal["all", "men", "women", "unisex"] = "all"
    activity: Literal["all", "daily", "office", "date", "sport", "formal", "evening", "vacation"] = "all"


@app.get("/")
def root():
    return {
        "message": "SelarasWangi API berjalan.",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health():
    return recommender.health()


@app.get("/metadata")
def metadata():
    return recommender.metadata()


@app.get("/perfumes")
def perfumes(
    query: str = "",
    limit: int = Query(80, ge=1, le=200),
):
    return {"perfumes": recommender.search_perfumes(query=query, limit=limit)}


@app.get("/metrics")
def metrics():
    if not METRICS_PATH.exists():
        return {}
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))


@app.get("/preview")
def preview(
    min_rating: float = Query(0.0, ge=0.0, le=5.0),
    min_year: int = 1900,
    max_year: int = 2026,
    limit: int = Query(20, ge=1, le=100),
):
    return recommender.preview(min_rating, min_year, max_year, limit)


@app.get("/summary")
def summary(
    min_rating: float = Query(0.0, ge=0.0, le=5.0),
    min_year: int = 1900,
    max_year: int = 2026,
):
    return recommender.summary(min_rating, min_year, max_year)


@app.get("/featured")
def featured():
    return recommender.featured()


@app.post("/recommend")
def recommend(payload: RecommendationRequest):
    return {
        "results": recommender.recommend(
            input_type=payload.input_type,
            perfume_name=payload.perfume_name,
            aroma_query=payload.aroma_query,
            top_n=payload.top_n,
            min_rating=payload.min_rating,
            min_year=payload.min_year,
            max_year=payload.max_year,
            preferred_gender=payload.preferred_gender,
            activity=payload.activity,
        )
    }

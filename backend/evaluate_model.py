import json
from pathlib import Path

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import train_test_split

from recommender import PerfumeRecommender, read_fragrantica_csv


BASE_DIR = Path(__file__).resolve().parent
PROCESSED_PATH = BASE_DIR / "dataset" / "processed" / "fragrantica_cleaned.csv"
RAW_PATH = BASE_DIR / "dataset" / "raw" / "fragrantica.csv"
SPLIT_DIR = BASE_DIR / "dataset" / "splits"
METRICS_PATH = BASE_DIR / "dataset" / "metrics.json"


def load_dataset() -> pd.DataFrame:
    source = PROCESSED_PATH if PROCESSED_PATH.exists() else RAW_PATH
    if not source.exists() or source.stat().st_size <= 3:
        raise FileNotFoundError(
            "Dataset belum ada. Simpan CSV ke backend/dataset/raw/fragrantica.csv lalu jalankan prepare_data.py"
        )
    return PerfumeRecommender.clean_dataframe(read_fragrantica_csv(source))


def main() -> None:
    df = load_dataset()
    if len(df) < 5:
        raise ValueError("Minimal butuh 5 baris data untuk train/test split.")

    train_df, test_df = train_test_split(df, test_size=0.2, random_state=42)
    vectorizer = TfidfVectorizer(stop_words="english")
    train_matrix = vectorizer.fit_transform(train_df["metadata_aroma"])
    test_matrix = vectorizer.transform(test_df["metadata_aroma"])
    best_scores = []
    batch_size = 256
    for start in range(0, test_matrix.shape[0], batch_size):
        batch_scores = cosine_similarity(test_matrix[start : start + batch_size], train_matrix)
        best_scores.extend(batch_scores.max(axis=1).tolist())

    max_scores = pd.Series(best_scores)
    metrics = {
        "total_rows": int(len(df)),
        "train_rows": int(len(train_df)),
        "test_rows": int(len(test_df)),
        "mean_best_similarity_percent": float(max_scores.mean() * 100),
        "median_best_similarity_percent": float(max_scores.median() * 100),
        "coverage_at_20_percent": float((max_scores >= 0.2).mean()),
    }

    SPLIT_DIR.mkdir(parents=True, exist_ok=True)
    train_df.to_csv(SPLIT_DIR / "train.csv", index=False)
    test_df.to_csv(SPLIT_DIR / "test.csv", index=False)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()

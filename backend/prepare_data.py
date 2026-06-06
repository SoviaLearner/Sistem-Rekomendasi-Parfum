from pathlib import Path

from recommender import PerfumeRecommender, read_fragrantica_csv


BASE_DIR = Path(__file__).resolve().parent
RAW_PATH = BASE_DIR / "dataset" / "raw" / "fragrantica.csv"
PROCESSED_PATH = BASE_DIR / "dataset" / "processed" / "fragrantica_cleaned.csv"


def main() -> None:
    if not RAW_PATH.exists() or RAW_PATH.stat().st_size <= 3:
        raise FileNotFoundError(
            "Dataset asli belum ada. Simpan file CSV ke backend/dataset/raw/fragrantica.csv"
        )

    df = read_fragrantica_csv(RAW_PATH)
    cleaned = PerfumeRecommender.clean_dataframe(df)
    PROCESSED_PATH.parent.mkdir(parents=True, exist_ok=True)
    cleaned.to_csv(PROCESSED_PATH, index=False)
    print(f"Cleaned dataset saved to {PROCESSED_PATH}")
    print(f"Rows: {len(cleaned)}")


if __name__ == "__main__":
    main()

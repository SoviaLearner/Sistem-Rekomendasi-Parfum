from pathlib import Path
from typing import Any

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


TEXT_COLUMNS = [
    "Top Notes",
    "Middle Notes",
    "Base Notes",
    "Main Accord 1",
    "Main Accord 2",
    "Main Accord 3",
    "Main Accord 4",
    "Main Accord 5",
]

NOTES_COLUMNS = ["Top Notes", "Middle Notes", "Base Notes"]
ACCORD_COLUMNS = [
    "Main Accord 1",
    "Main Accord 2",
    "Main Accord 3",
    "Main Accord 4",
    "Main Accord 5",
]

ACTIVITY_AROMA_MAP = {
    "daily": "fresh clean citrus musk light floral soft",
    "office": "clean musky woody aromatic powdery fresh elegant",
    "date": "vanilla amber sweet rose warm spicy sensual musky",
    "sport": "fresh citrus aquatic green aromatic energetic",
    "formal": "woody amber leather iris aromatic elegant",
    "evening": "amber vanilla oud warm spicy smoky balsamic",
    "vacation": "coconut tropical citrus marine fresh fruity floral",
}

REQUIRED_COLUMNS = [
    "url",
    "Perfume",
    "Brand",
    "Gender",
    "Rating Value",
    "Year",
    *TEXT_COLUMNS,
]

COLUMN_ALIASES = {
    "Top": "Top Notes",
    "Middle": "Middle Notes",
    "Base": "Base Notes",
    "mainaccord1": "Main Accord 1",
    "mainaccord2": "Main Accord 2",
    "mainaccord3": "Main Accord 3",
    "mainaccord4": "Main Accord 4",
    "mainaccord5": "Main Accord 5",
}


def read_fragrantica_csv(path: str | Path) -> pd.DataFrame:
    path = Path(path)
    attempts = [
        {"encoding": "utf-8", "sep": ","},
        {"encoding": "utf-8-sig", "sep": ","},
        {"encoding": "latin1", "sep": ";"},
        {"encoding": "cp1252", "sep": ";"},
        {"encoding": "latin1", "sep": ","},
    ]

    for options in attempts:
        try:
            df = pd.read_csv(path, **options)
            if len(df.columns) > 1:
                return df
        except Exception:
            continue

    raise ValueError(f"CSV tidak bisa dibaca atau format kolom tidak dikenali: {path}")


class PerfumeRecommender:
    def __init__(self, dataset_path: str | Path):
        self.dataset_path = Path(dataset_path)
        self.has_real_data = self.dataset_path.exists() and self.dataset_path.stat().st_size > 3
        self.data = self._load_data()
        self.vectorizer = TfidfVectorizer(stop_words="english")
        self.tfidf_matrix = self.vectorizer.fit_transform(self.data["metadata_aroma"])

    def _load_data(self) -> pd.DataFrame:
        if not self.has_real_data:
            return pd.DataFrame(
                [
                    {
                        "Perfume": "Contoh Parfum",
                        "Brand": "Contoh Brand",
                        "Gender": "Unisex",
                        "Rating Value": 0,
                        "Year": 2026,
                        "Top Notes": "",
                        "Middle Notes": "",
                        "Base Notes": "",
                        "Main Accord 1": "sample",
                        "Main Accord 2": "aroma",
                        "Main Accord 3": "",
                        "Main Accord 4": "",
                        "Main Accord 5": "",
                        "metadata_aroma": "sample aroma",
                    }
                ]
            )

        df = read_fragrantica_csv(self.dataset_path)
        return self.clean_dataframe(df)

    @staticmethod
    def clean_dataframe(df: pd.DataFrame) -> pd.DataFrame:
        df = df.rename(
            columns={source: target for source, target in COLUMN_ALIASES.items() if source in df.columns}
        )

        for column in REQUIRED_COLUMNS:
            if column not in df.columns:
                df[column] = ""

        for column in TEXT_COLUMNS:
            df[column] = (
                df[column]
                .fillna("")
                .astype(str)
                .str.strip()
                .replace({"nan": "", "None": "", "unknown": "", "Unknown": ""})
            )

        df["metadata_aroma"] = df[TEXT_COLUMNS].agg(" ".join, axis=1).str.lower()
        rating_text = df["Rating Value"].astype(str).str.replace(",", ".", regex=False)
        df["Rating Value"] = pd.to_numeric(rating_text, errors="coerce").fillna(0)
        df["Year"] = pd.to_numeric(df["Year"], errors="coerce").fillna(0).astype(int)
        df["Perfume"] = df["Perfume"].fillna("").astype(str).str.strip()
        df["Brand"] = df["Brand"].fillna("").astype(str).str.strip()
        df["Gender"] = df["Gender"].fillna("Unknown").astype(str).str.strip()

        perfume_alpha_count = df["Perfume"].str.replace(r"[^A-Za-z]", "", regex=True).str.len()
        brand_alpha_count = df["Brand"].str.replace(r"[^A-Za-z]", "", regex=True).str.len()
        accord_count = df[ACCORD_COLUMNS].apply(lambda row: sum(bool(str(value).strip()) for value in row), axis=1)
        has_identity = (df["Perfume"] != "") & (df["Brand"] != "")
        has_readable_name = (perfume_alpha_count >= 3) & (brand_alpha_count >= 2)
        has_valid_numeric = (df["Rating Value"] >= 2.5) & (df["Year"] >= 1900) & (df["Year"] <= 2026)
        notes_text = df[NOTES_COLUMNS].agg(" ".join, axis=1).str.strip()
        has_aroma_context = (notes_text.str.len() >= 12) & (accord_count >= 3)

        df = df[has_identity & has_readable_name & has_valid_numeric & has_aroma_context].copy()
        df["dedupe_key"] = df["Perfume"].str.lower().str.strip()
        df = df.sort_values(["Rating Value", "Year"], ascending=[False, False])
        df = df.drop_duplicates("dedupe_key", keep="first").drop(columns=["dedupe_key"])
        df["metadata_aroma"] = df[TEXT_COLUMNS].agg(" ".join, axis=1).str.lower().str.replace(r"\s+", " ", regex=True)
        return df.reset_index(drop=True)

    def health(self) -> dict[str, Any]:
        return {
            "status": "ok",
            "has_real_data": self.has_real_data,
            "total_rows": int(len(self.data)) if self.has_real_data else 0,
            "dataset_path": str(self.dataset_path),
        }

    def metadata(self) -> dict[str, Any]:
        real_df = self.data if self.has_real_data else pd.DataFrame(columns=REQUIRED_COLUMNS)
        years = pd.to_numeric(real_df.get("Year", pd.Series(dtype=int)), errors="coerce").dropna()
        return {
            "has_real_data": self.has_real_data,
            "total_rows": int(len(real_df)),
            "perfumes": self.search_perfumes(limit=80),
            "brands": real_df["Brand"].dropna().value_counts().head(10).to_dict()
            if "Brand" in real_df
            else {},
            "genders": real_df["Gender"].dropna().value_counts().to_dict()
            if "Gender" in real_df
            else {},
            "min_year": int(years.min()) if not years.empty else 1900,
            "max_year": int(years.max()) if not years.empty else 2026,
        }

    def search_perfumes(self, query: str = "", limit: int = 80) -> list[str]:
        if not self.has_real_data or "Perfume" not in self.data:
            return []

        perfumes = self.data[["Perfume", "Rating Value", "Year"]].dropna().copy()
        if query.strip():
            query_text = query.strip().lower()
            perfumes = perfumes[perfumes["Perfume"].str.lower().str.contains(query_text, regex=False)]

        if query.strip():
            perfumes = perfumes.sort_values("Perfume", key=lambda values: values.str.lower())
        else:
            perfumes = perfumes.sort_values(["Rating Value", "Year", "Perfume"], ascending=[False, False, True])
        return perfumes["Perfume"].head(limit).tolist()

    def preview(self, min_rating: float, min_year: int, max_year: int, limit: int = 20) -> list[dict[str, Any]]:
        filtered = self._filter_data(self.data, min_rating, min_year, max_year)
        return filtered[["Perfume", "Brand", "Gender", "Rating Value", "Year"]].head(limit).to_dict("records")

    def featured(self) -> dict[str, Any]:
        if not self.has_real_data:
            return {}

        row = self.data.sort_values(["Rating Value", "Year"], ascending=[False, False]).iloc[0]
        return {
            "Perfume": row.get("Perfume", ""),
            "Brand": row.get("Brand", ""),
            "Gender": row.get("Gender", ""),
            "Rating Value": float(row.get("Rating Value", 0)),
            "Year": int(row.get("Year", 0)),
            "Top Notes": row.get("Top Notes", ""),
            "Middle Notes": row.get("Middle Notes", ""),
            "Base Notes": row.get("Base Notes", ""),
            "Main Accord 1": row.get("Main Accord 1", ""),
            "Main Accord 2": row.get("Main Accord 2", ""),
            "Main Accord 3": row.get("Main Accord 3", ""),
            "url": row.get("url", ""),
        }

    def summary(self, min_rating: float, min_year: int, max_year: int) -> dict[str, Any]:
        filtered = self._filter_data(self.data, min_rating, min_year, max_year)
        rating_bins = {
            "2.5-2.9": int(((filtered["Rating Value"] >= 2.5) & (filtered["Rating Value"] < 3.0)).sum()),
            "3.0-3.4": int(((filtered["Rating Value"] >= 3.0) & (filtered["Rating Value"] < 3.5)).sum()),
            "3.5-3.9": int(((filtered["Rating Value"] >= 3.5) & (filtered["Rating Value"] < 4.0)).sum()),
            "4.0-4.4": int(((filtered["Rating Value"] >= 4.0) & (filtered["Rating Value"] < 4.5)).sum()),
            "4.5-5.0": int(((filtered["Rating Value"] >= 4.5) & (filtered["Rating Value"] <= 5.0)).sum()),
        }
        year_counts = (
            filtered["Year"]
            .dropna()
            .astype(int)
            .value_counts()
            .sort_index()
            .tail(25)
            .to_dict()
        )
        accords = filtered[ACCORD_COLUMNS].stack().astype(str).str.strip()
        accords = accords[accords != ""]
        return {
            "total_rows": int(len(filtered)) if self.has_real_data else 0,
            "brands": filtered["Brand"].dropna().value_counts().head(10).to_dict(),
            "genders": filtered["Gender"].dropna().value_counts().to_dict(),
            "rating_bins": rating_bins,
            "years": {str(year): int(count) for year, count in year_counts.items()},
            "accords": accords.value_counts().head(12).to_dict(),
        }

    def recommend(
        self,
        input_type: str,
        perfume_name: str | None,
        aroma_query: str | None,
        top_n: int,
        min_rating: float,
        min_year: int,
        max_year: int,
        preferred_gender: str = "all",
        activity: str = "all",
    ) -> list[dict[str, Any]]:
        if not self.has_real_data:
            return []

        activity_query = ACTIVITY_AROMA_MAP.get(activity, "")
        if input_type == "aroma":
            query = " ".join([(aroma_query or "").strip().lower(), activity_query]).strip()
            if not query:
                return []
            query_vector = self.vectorizer.transform([query])
            scores = cosine_similarity(query_vector, self.tfidf_matrix).flatten()
        else:
            matches = self.data.index[self.data["Perfume"] == perfume_name].tolist()
            if not matches:
                return []
            selected_index = matches[0]
            scores = cosine_similarity(self.tfidf_matrix[selected_index], self.tfidf_matrix).flatten()
            if activity_query:
                activity_vector = self.vectorizer.transform([activity_query])
                activity_scores = cosine_similarity(activity_vector, self.tfidf_matrix).flatten()
                scores = (scores * 0.75) + (activity_scores * 0.25)

        results = self.data.copy()
        results["Similarity Score"] = scores * 100
        if input_type == "perfume" and perfume_name:
            results = results[results["Perfume"] != perfume_name]

        results = self._filter_data(results, min_rating, min_year, max_year)
        if preferred_gender != "all":
            results = results[results["Gender"].str.lower() == preferred_gender.lower()]
        results = results.sort_values("Similarity Score", ascending=False).head(top_n)
        return results[
            ["Perfume", "Brand", "Gender", "Rating Value", "Year", "Similarity Score", "url"]
        ].to_dict("records")

    def _filter_data(
        self,
        df: pd.DataFrame,
        min_rating: float,
        min_year: int,
        max_year: int,
    ) -> pd.DataFrame:
        rating = pd.to_numeric(df["Rating Value"], errors="coerce").fillna(0)
        year = pd.to_numeric(df["Year"], errors="coerce").fillna(0)
        return df[(rating >= min_rating) & (year >= min_year) & (year <= max_year)]

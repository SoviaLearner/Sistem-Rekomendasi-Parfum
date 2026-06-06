# SelarasWangi

SelarasWangi adalah aplikasi rekomendasi parfum berbasis Content-Based Filtering. Sistem mencocokkan karakter aroma dari dataset Fragrantica menggunakan TF-IDF dan Cosine Similarity, lalu menampilkan rekomendasi parfum sesuai preferensi pengguna.

## Link Publik

Frontend:

```text
https://selaraswangi.vercel.app
```

Backend API:

```text
https://sovia8877-selaraswangi-api.hf.space
```

Health check backend:

```text
https://sovia8877-selaraswangi-api.hf.space/health
```

## Catatan Deployment

Deployment saat ini memakai platform gratis tanpa billing/card tambahan:

- Frontend: Vercel Free.
- Backend: Hugging Face Spaces Public Docker.
- Dataset disimpan di dalam backend repository Space, sehingga tidak membutuhkan database berbayar.

Catatan: layanan gratis dapat mengalami cold start ketika lama tidak diakses, jadi request pertama kadang sedikit lebih lambat.

## Arsitektur

- `backend/`: FastAPI, preprocessing dataset, TF-IDF, Cosine Similarity, dan output JSON.
- `frontend/`: Next.js, Tailwind CSS, tampilan web, filter gender/aktivitas, EDA, dan kartu rekomendasi.

```text
rekomendasi-parfum/
|-- backend/
|   |-- dataset/
|   |   |-- raw/fragrantica.csv
|   |   |-- processed/fragrantica_cleaned.csv
|   |   `-- splits/
|   |-- Dockerfile
|   |-- main.py
|   |-- recommender.py
|   `-- requirements.txt
|-- frontend/
|   |-- src/app/
|   |-- vercel.json
|   |-- package.json
|   `-- tailwind.config.js
`-- README.md
```

## Tech Stack

- Frontend: Next.js, React, Tailwind CSS, lucide-react.
- Backend: FastAPI, Uvicorn, Pandas, scikit-learn.
- Model approach: TF-IDF Vectorizer dan Cosine Similarity.
- Deployment: Vercel untuk frontend dan Hugging Face Spaces Docker untuk backend.

## Dataset

Dataset utama berasal dari Fragrantica dan sudah dibersihkan sebelum digunakan aplikasi.

File dataset:

```text
backend/dataset/raw/fragrantica.csv
backend/dataset/processed/fragrantica_cleaned.csv
backend/dataset/splits/train.csv
backend/dataset/splits/test.csv
```

Kolom utama yang digunakan:

- `Perfume`
- `Brand`
- `Gender`
- `Rating Value`
- `Year`
- `Top Notes`
- `Middle Notes`
- `Base Notes`
- `Main Accord 1`
- `Main Accord 2`
- `Main Accord 3`
- `Main Accord 4`
- `Main Accord 5`

## Fitur

- Landing page SelarasWangi dengan tema visual parfum.
- Dark mode dan light mode.
- Tab Beranda, Panduan & Tentang, Jelajahi Data, dan Temukan Wangimu.
- EDA dengan filter minimum rating, rentang tahun, dan jumlah rekomendasi.
- Pencarian parfum berdasarkan nama agar pengguna tidak perlu scroll panjang.
- Input rekomendasi melalui parfum favorit atau deskripsi aroma bebas.
- Filter gender: semua gender, women, men, dan unisex.
- Filter aktivitas: harian, kerja/kampus, kencan, olahraga, formal, acara malam, dan liburan.
- Rekomendasi parfum dalam bentuk kartu dengan persentase kemiripan.
- Tombol `More Info / Kunjungi Web` menuju halaman referensi parfum.

## Running Backend Lokal

```powershell
cd backend
pip install -r requirements.txt
python prepare_data.py
python evaluate_model.py
python -m uvicorn main:app --reload --port 8029
```

Cek backend lokal:

```text
http://localhost:8029/health
http://localhost:8029/docs
```

## Running Frontend Lokal

```powershell
cd frontend
npm install
npm run dev
```

Buka frontend lokal:

```text
http://localhost:3107
```

Jika backend memakai URL lain, buat atau ubah file `frontend/.env.local`:

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:8029
```

## Deploy Backend ke Hugging Face Spaces

Backend deploy menggunakan Hugging Face Spaces dengan SDK Docker.

Pengaturan Space:

- Space name: `selaraswangi-api`
- SDK: `Docker`
- Visibility: `Public`
- Hardware: `Free`
- Port Docker: `7860`

File penting:

```text
backend/Dockerfile
backend/requirements.txt
backend/main.py
backend/recommender.py
backend/dataset/
```

Setelah Space berhasil build, cek:

```text
https://sovia8877-selaraswangi-api.hf.space/health
```

## Deploy Frontend ke Vercel

Frontend deploy menggunakan Vercel Free.

Root directory:

```text
frontend
```

Environment variable production:

```text
NEXT_PUBLIC_API_BASE_URL=https://sovia8877-selaraswangi-api.hf.space
```

URL production:

```text
https://selaraswangi.vercel.app
```

## Endpoint Backend

- `GET /`: informasi API.
- `GET /health`: cek status API dan jumlah data.
- `GET /metadata`: data awal untuk dropdown parfum.
- `GET /perfumes?query=...`: pencarian nama parfum.
- `GET /metrics`: metrik train-test dan evaluasi sederhana.
- `GET /preview`: preview data EDA.
- `GET /summary`: ringkasan EDA.
- `GET /featured`: sorotan parfum.
- `POST /recommend`: hasil rekomendasi parfum.

## Keamanan

Jika pernah membagikan token Hugging Face untuk deploy, revoke token tersebut setelah deployment selesai melalui:

```text
https://huggingface.co/settings/tokens
```

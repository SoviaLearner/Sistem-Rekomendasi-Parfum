# SelarasWangi

Sistem rekomendasi parfum berbasis Content-Based Filtering menggunakan TF-IDF dan Cosine Similarity.

## Arsitektur

- `backend/`: FastAPI, preprocessing dataset, TF-IDF, Cosine Similarity, dan output JSON.
- `frontend/`: Next.js, Tailwind CSS, tampilan web, filter gender/aktivitas, dan kartu rekomendasi.

## Struktur Project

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
`-- render.yaml
```

## Dataset

Letakkan dataset Fragrantica pada:

```text
backend/dataset/raw/fragrantica.csv
```

Dataset bersih yang dipakai aplikasi:

```text
backend/dataset/processed/fragrantica_cleaned.csv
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

## Running Backend Lokal

```powershell
cd backend
pip install -r requirements.txt
python prepare_data.py
python evaluate_model.py
python -m uvicorn main:app --reload --port 8029
```

API dapat dicek di:

```text
http://localhost:8029/docs
http://localhost:8029/health
```

## Running Frontend Lokal

Buka terminal baru:

```powershell
cd frontend
npm install
npm run dev
```

Frontend dapat dibuka di:

```text
http://localhost:3107
```

Jika backend memakai URL lain, buat file `frontend/.env.local`:

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:8029
```

## Deployment Backend Docker

Backend sudah disiapkan dengan Docker:

```text
backend/Dockerfile
backend/.dockerignore
render.yaml
```

### Opsi 1: Hugging Face Spaces Docker

Ini opsi paling sederhana jika ingin gratis tanpa billing/card untuk demo publik.

1. Buka `https://huggingface.co/spaces`.
2. Pilih `Create new Space`.
3. Isi Space name, misalnya `selaraswangi-api`.
4. Pilih SDK: `Docker`.
5. Visibility: `Public`.
6. Setelah Space dibuat, pilih tab `Files`.
7. Upload/copy isi folder `backend/` ke Space, atau push folder `backend/` ke repo Space via Git.
8. Pastikan Dockerfile listen ke port `7860`.
9. Tunggu build selesai.

Endpoint backend nanti dapat dicek di:

```text
https://username-selaraswangi-api.hf.space/health
https://username-selaraswangi-api.hf.space/docs
```

Jika `/health` mengembalikan `status: ok`, pakai URL `.hf.space` itu sebagai `NEXT_PUBLIC_API_BASE_URL` di Vercel.

### Opsi 2: Koyeb Free Instance

Koyeb juga gratis untuk satu web service, tetapi beberapa akun/region bisa meminta verifikasi tambahan.

1. Buka `https://app.koyeb.com`.
2. Login atau daftar dengan GitHub.
3. Pilih `Create Service`.
4. Source: GitHub repository `SoviaLearner/Sistem-Rekomendasi-Parfum`.
5. Builder: Dockerfile.
6. Root directory: `backend`.
7. Instance type: `Free`.
8. Region: Frankfurt atau Washington, D.C.
9. Port: `7860`, atau set environment variable `PORT=8000` jika ingin port `8000`.
10. Deploy.

Setelah deploy selesai, cek:

```text
https://nama-service.koyeb.app/health
https://nama-service.koyeb.app/docs
```

Jika `/health` mengembalikan `status: ok`, backend sudah siap dipakai frontend.

### Opsi 3: Render Free Web Service

Render juga bisa dipakai, tetapi free service biasanya memiliki cold start setelah idle.

1. Push project ke GitHub.
2. Buka Render.com.
3. Pilih `New Web Service`.
4. Connect repository GitHub.
5. Pilih environment `Docker`.
6. Root directory: `backend`.
7. Health check path: `/health`.
8. Deploy.

Setelah deploy selesai, cek:

```text
https://nama-backend.onrender.com/health
https://nama-backend.onrender.com/docs
```

Jika `/health` mengembalikan `status: ok`, backend sudah siap ditembak frontend.

## Deployment Frontend Vercel

Frontend sudah disiapkan dengan:

```text
frontend/vercel.json
frontend/.env.example
```

Langkah deploy:

1. Buka Vercel.
2. Import repository GitHub.
3. Set `Root Directory` ke `frontend`.
4. Tambahkan Environment Variable:

```text
NEXT_PUBLIC_API_BASE_URL=https://nama-backend.onrender.com
```

5. Klik deploy.

Setelah live, cek:

```text
https://nama-frontend.vercel.app
```

## Urutan Deploy yang Benar

1. Deploy backend dulu.
2. Pastikan `/health` dan `/docs` backend bisa dibuka.
3. Copy URL backend.
4. Masukkan URL backend ke env Vercel `NEXT_PUBLIC_API_BASE_URL`.
5. Deploy frontend.
6. Coba fitur rekomendasi dari halaman Vercel.

## Endpoint Penting

- `GET /health`: cek API dan jumlah data.
- `GET /metadata`: data awal untuk dropdown parfum.
- `GET /perfumes?query=...`: pencarian nama parfum.
- `GET /summary`: ringkasan EDA.
- `GET /featured`: sorotan parfum.
- `POST /recommend`: hasil rekomendasi parfum.

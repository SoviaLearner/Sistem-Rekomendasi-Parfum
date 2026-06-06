"use client";

import {
  BookOpen,
  Citrus,
  Database,
  ExternalLink,
  FlaskConical,
  Flower2,
  Github,
  Instagram,
  Leaf,
  Mail,
  House,
  Moon,
  RefreshCcw,
  Search,
  Sparkles,
  Sun,
  Users,
  Waves,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type MenuKey = "home" | "about" | "eda" | "recommendation";
type InputType = "perfume" | "aroma";
type PreferredGender = "all" | "men" | "women" | "unisex";
type Activity = "all" | "daily" | "office" | "date" | "sport" | "formal" | "evening" | "vacation";

type Metadata = {
  has_real_data: boolean;
  total_rows: number;
  perfumes: string[];
  brands: Record<string, number>;
  genders: Record<string, number>;
  min_year: number;
  max_year: number;
};

type Summary = {
  total_rows: number;
  brands: Record<string, number>;
  genders: Record<string, number>;
  rating_bins: Record<string, number>;
  years: Record<string, number>;
  accords: Record<string, number>;
};

type Metrics = {
  total_rows?: number;
  train_rows?: number;
  test_rows?: number;
  mean_best_similarity_percent?: number;
  median_best_similarity_percent?: number;
  coverage_at_20_percent?: number;
};

type PreviewRow = {
  Perfume: string;
  Brand: string;
  Gender: string;
  "Rating Value": number;
  Year: number;
};

type Recommendation = PreviewRow & {
  "Similarity Score": number;
  url?: string;
};

type FeaturedPerfume = PreviewRow & {
  "Top Notes"?: string;
  "Middle Notes"?: string;
  "Base Notes"?: string;
  "Main Accord 1"?: string;
  "Main Accord 2"?: string;
  "Main Accord 3"?: string;
  url?: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8029";

const tabs = [
  { key: "home" as const, label: "Beranda", icon: House },
  { key: "about" as const, label: "Panduan & Tentang", icon: BookOpen },
  { key: "eda" as const, label: "Jelajahi Data", icon: FlaskConical },
  { key: "recommendation" as const, label: "Temukan Wangimu", icon: Sparkles },
];

const genderOptions: { value: PreferredGender; label: string }[] = [
  { value: "all", label: "Semua Gender" },
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "unisex", label: "Unisex" },
];

const activityOptions: { value: Activity; label: string; helper: string }[] = [
  { value: "all", label: "Semua Aktivitas", helper: "Tidak menambah konteks aktivitas." },
  { value: "daily", label: "Harian", helper: "Fresh, clean, soft, ringan." },
  { value: "office", label: "Kerja / Kampus", helper: "Clean, musky, woody, elegan." },
  { value: "date", label: "Kencan", helper: "Vanilla, amber, rose, sensual." },
  { value: "sport", label: "Olahraga", helper: "Fresh, citrus, aquatic, energetic." },
  { value: "formal", label: "Formal", helper: "Woody, amber, leather, polished." },
  { value: "evening", label: "Acara Malam", helper: "Warm spicy, oud, smoky, bold." },
  { value: "vacation", label: "Liburan", helper: "Tropical, coconut, marine, fruity." },
];

const emptyMetadata: Metadata = {
  has_real_data: false,
  total_rows: 0,
  perfumes: [],
  brands: {},
  genders: {},
  min_year: 1900,
  max_year: 2026,
};

const emptySummary: Summary = {
  total_rows: 0,
  brands: {},
  genders: {},
  rating_bins: {},
  years: {},
  accords: {},
};

export default function Home() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeMenu, setActiveMenu] = useState<MenuKey>("home");
  const [metadata, setMetadata] = useState<Metadata>(emptyMetadata);
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [metrics, setMetrics] = useState<Metrics>({});
  const [featured, setFeatured] = useState<FeaturedPerfume | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [inputType, setInputType] = useState<InputType>("perfume");
  const [preferredGender, setPreferredGender] = useState<PreferredGender>("all");
  const [activity, setActivity] = useState<Activity>("all");
  const [selectedPerfume, setSelectedPerfume] = useState("");
  const [perfumeSearch, setPerfumeSearch] = useState("");
  const [perfumeOptions, setPerfumeOptions] = useState<string[]>([]);
  const [aromaQuery, setAromaQuery] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [topN, setTopN] = useState(10);
  const [yearRange, setYearRange] = useState<[number, number]>([1900, 2026]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    async function loadMetadata() {
      try {
        const response = await fetch(`${API_BASE}/metadata`);
        const data = (await response.json()) as Metadata;
        setMetadata(data);
        setYearRange([data.min_year, data.max_year]);
        setSelectedPerfume(data.perfumes[0] || "");
        setPerfumeOptions(data.perfumes);
      } catch {
        setMetadata(emptyMetadata);
      }
    }

    loadMetadata();
  }, []);

  useEffect(() => {
    async function loadMetrics() {
      try {
        const response = await fetch(`${API_BASE}/metrics`);
        setMetrics((await response.json()) as Metrics);
      } catch {
        setMetrics({});
      }
    }

    loadMetrics();
  }, []);

  useEffect(() => {
    async function loadFeatured() {
      try {
        const response = await fetch(`${API_BASE}/featured`);
        setFeatured((await response.json()) as FeaturedPerfume);
      } catch {
        setFeatured(null);
      }
    }

    loadFeatured();
  }, []);

  useEffect(() => {
    async function loadEdaData() {
      const params = new URLSearchParams({
        min_rating: String(minRating),
        min_year: String(yearRange[0]),
        max_year: String(yearRange[1]),
      });

      try {
        const [previewResponse, summaryResponse] = await Promise.all([
          fetch(`${API_BASE}/preview?${params.toString()}&limit=20`),
          fetch(`${API_BASE}/summary?${params.toString()}`),
        ]);
        setPreview((await previewResponse.json()) as PreviewRow[]);
        setSummary((await summaryResponse.json()) as Summary);
      } catch {
        setPreview([]);
        setSummary(emptySummary);
      }
    }

    loadEdaData();
  }, [minRating, yearRange]);

  const brandEntries = useMemo(() => Object.entries(summary.brands).slice(0, 8), [summary.brands]);
  const genderEntries = useMemo(() => Object.entries(summary.genders), [summary.genders]);
  const ratingEntries = useMemo(() => Object.entries(summary.rating_bins), [summary.rating_bins]);
  const yearEntries = useMemo(() => Object.entries(summary.years), [summary.years]);
  const accordEntries = useMemo(() => Object.entries(summary.accords).slice(0, 10), [summary.accords]);

  async function handlePerfumeSearch() {
    try {
      const params = new URLSearchParams({ query: perfumeSearch, limit: "80" });
      const response = await fetch(`${API_BASE}/perfumes?${params.toString()}`);
      const data = (await response.json()) as { perfumes: string[] };
      setPerfumeOptions(data.perfumes);
      setSelectedPerfume(data.perfumes[0] || "");
    } catch {
      setPerfumeOptions([]);
    }
  }

  async function handleRecommendation() {
    setLoading(true);
    setHasSearched(true);
    try {
      const response = await fetch(`${API_BASE}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input_type: inputType,
          perfume_name: selectedPerfume,
          aroma_query: aromaQuery,
          top_n: topN,
          min_rating: minRating,
          min_year: yearRange[0],
          max_year: yearRange[1],
          preferred_gender: preferredGender,
          activity,
        }),
      });
      const data = (await response.json()) as { results: Recommendation[] };
      setRecommendations(data.results);
    } catch {
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  }

  function resetRecommendation() {
    setHasSearched(false);
    setRecommendations([]);
    setAromaQuery("");
    setInputType("perfume");
    setPreferredGender("all");
    setActivity("all");
    setSelectedPerfume(metadata.perfumes[0] || "");
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#E6E6FA] text-[#211B2F] transition-colors duration-300 dark:bg-[#1B102B] dark:text-[#F3ECFF]">
      <div className="pointer-events-none fixed inset-0 opacity-60 dark:opacity-30">
        <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-white/50 blur-3xl" />
        <div className="absolute right-0 top-32 h-96 w-96 rounded-full bg-[#BBA3E8]/40 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-[#D8C7FF]/40 blur-3xl" />
      </div>
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="sticky top-0 z-20 -mx-4 border-b border-[#4B1678]/10 bg-[#E6E6FA]/85 px-4 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#1B102B]/90 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#5A189A] dark:text-[#D8B4FE]">
                  SelarasWangi
                </p>
                <h1 className="font-serif text-2xl font-semibold text-[#34105F] dark:text-[#F3ECFF]">
                  Perfume Recommender
                </h1>
              </div>
              <ThemeToggle darkMode={darkMode} setDarkMode={setDarkMode} />
            </div>

            <nav className="flex gap-2 overflow-x-auto rounded-full border border-[#4B1678]/10 bg-white/80 p-1 shadow-[0_18px_55px_rgba(75,22,120,0.12)] backdrop-blur dark:border-white/10 dark:bg-[#2A1842]/85">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveMenu(tab.key)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                      activeMenu === tab.key
                        ? "bg-[#4B1678] text-white shadow-[0_10px_28px_rgba(75,22,120,0.26)]"
                        : "text-[#3C2B50]/75 hover:bg-[#F4EEFF] dark:text-[#F3ECFF]/75 dark:hover:bg-white/5"
                    }`}
                  >
                    <Icon size={16} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        <section className="flex-1 py-8 lg:py-10">
          {activeMenu === "home" && (
            <HomeView
              metadata={metadata}
              metrics={metrics}
              featured={featured}
              setActiveMenu={setActiveMenu}
            />
          )}
          {activeMenu === "about" && <AboutView />}
          {activeMenu === "eda" && (
            <EdaView
              minRating={minRating}
              setMinRating={setMinRating}
              topN={topN}
              setTopN={setTopN}
              yearRange={yearRange}
              setYearRange={setYearRange}
              metadata={metadata}
              summary={summary}
              preview={preview}
              brandEntries={brandEntries}
              genderEntries={genderEntries}
              ratingEntries={ratingEntries}
              yearEntries={yearEntries}
              accordEntries={accordEntries}
              metrics={metrics}
            />
          )}
          {activeMenu === "recommendation" && (
            <RecommendationView
              metadata={metadata}
              inputType={inputType}
              setInputType={setInputType}
              preferredGender={preferredGender}
              setPreferredGender={setPreferredGender}
              activity={activity}
              setActivity={setActivity}
              selectedPerfume={selectedPerfume}
              setSelectedPerfume={setSelectedPerfume}
              perfumeSearch={perfumeSearch}
              setPerfumeSearch={setPerfumeSearch}
              perfumeOptions={perfumeOptions}
              handlePerfumeSearch={handlePerfumeSearch}
              aromaQuery={aromaQuery}
              setAromaQuery={setAromaQuery}
              topN={topN}
              minRating={minRating}
              yearRange={yearRange}
              recommendations={recommendations}
              hasSearched={hasSearched}
              loading={loading}
              handleRecommendation={handleRecommendation}
              resetRecommendation={resetRecommendation}
            />
          )}
        </section>
        <SiteFooter setActiveMenu={setActiveMenu} />
      </div>
    </main>
  );
}

function ThemeToggle(props: { darkMode: boolean; setDarkMode: (value: boolean) => void }) {
  return (
    <button
      className="inline-flex items-center gap-2 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm font-semibold text-[#1A1A1A] shadow-sm transition hover:border-[#5A189A] dark:border-white/10 dark:bg-[#2A1842] dark:text-[#F3ECFF]"
      onClick={() => props.setDarkMode(!props.darkMode)}
      title="Ganti mode tampilan"
    >
      {props.darkMode ? <Sun size={18} /> : <Moon size={18} />}
      {props.darkMode ? "Light Mode" : "Dark Mode"}
    </button>
  );
}

function HomeView(props: {
  metadata: Metadata;
  metrics: Metrics;
  featured: FeaturedPerfume | null;
  setActiveMenu: (value: MenuKey) => void;
}) {
  const steps = [
    ["1", "Atur Preferensi", "Gunakan menu Jelajahi Data untuk mengatur rating, tahun rilis, dan jumlah rekomendasi."],
    ["2", "Pilih Metode Input", "Cari berdasarkan parfum favorit atau ketik karakter aroma impianmu secara bebas."],
    ["3", "Temukan Wangimu", "SelarasWangi menampilkan parfum dengan tingkat keselarasan aroma terbaik."],
  ];

  return (
    <div className="grid gap-8">
      <section className="relative overflow-hidden rounded-[38px] border border-white/70 bg-white/90 shadow-[0_30px_90px_rgba(75,22,120,0.18)] backdrop-blur dark:border-white/10 dark:bg-[#2A1842]/90">
        <SparkleMark className="absolute left-8 top-8 text-[#6D28D9]/25" />
        <SparkleMark className="absolute bottom-10 right-10 text-[#6D28D9]/30" />
        <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:p-14">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#5A189A] dark:text-[#D8B4FE]">
              Fragrance Recommender
            </p>
            <h2 className="mt-4 max-w-2xl font-serif text-5xl font-semibold leading-[0.94] text-[#34105F] sm:text-6xl lg:text-7xl dark:text-[#F7F0FF]">
              SelarasWangi
            </h2>
            <p className="mt-5 max-w-3xl text-2xl font-semibold leading-snug text-[#2D2438] dark:text-[#F7F0FF]">
              Bingung cari parfum yang cocok? Yuk, coba SelarasWangi!
            </p>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-[#51435F] dark:text-[#E8DAFF]/78">
              Sistem rekomendasi yang membaca jejak aroma, preferensi,
              dan gaya aktivitasmu untuk menemukan parfum yang terasa paling dekat dengan dirimu.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                className="rounded-full bg-[#4B1678] px-7 py-3 text-sm font-semibold text-white shadow-[0_16px_40px_rgba(75,22,120,0.28)]"
                type="button"
                onClick={() => props.setActiveMenu("recommendation")}
              >
                Temukan Wangimu
              </button>
              <button
                className="rounded-full border border-[#4B1678]/20 bg-white/70 px-7 py-3 text-sm font-semibold text-[#4B1678] dark:bg-white/10 dark:text-[#F3ECFF]"
                type="button"
                onClick={() => props.setActiveMenu("eda")}
              >
                Jelajahi Data
              </button>
            </div>
            <RibbonText />
          </div>
          <div className="relative grid content-center">
            <PerfumeHeroArt />
          </div>
        </div>
        <div className="grid gap-3 border-t border-[#4B1678]/10 bg-[#F7F2FF]/80 p-5 text-sm text-[#51435F] dark:border-white/10 dark:bg-[#1B102B]/50 dark:text-[#E8DAFF]/75 sm:grid-cols-3">
          <StatusPill label="Koleksi parfum" value={`${props.metadata.total_rows.toLocaleString("id-ID")} pilihan`} />
          <StatusPill label="Mesin pencocokan" value="Aroma-based matching" />
          <StatusPill label="Mode input" value="Parfum favorit atau aroma bebas" />
        </div>
      </section>

      <TrendingAccents />

      <section>
        <h3 className="font-serif text-3xl font-semibold text-[#34105F] dark:text-[#F7F0FF]">Cara Menggunakan</h3>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {steps.map(([number, title, description]) => (
            <article
              key={number}
              className="relative overflow-hidden rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_18px_45px_rgba(75,22,120,0.12)] dark:border-white/10 dark:bg-[#2A1842]"
            >
              <Sparkles className="absolute right-5 top-5 text-[#7C3AED]/25" size={22} />
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#4B1678] font-serif text-xl font-semibold text-white">
                {number}
              </div>
              <h4 className="mt-5 text-xl font-semibold text-[#34105F] dark:text-[#F7F0FF]">{title}</h4>
              <p className="mt-3 leading-7 text-[#5C4B6A] dark:text-[#E8DAFF]/72">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <FeaturedPerfumeSection featured={props.featured} />
      <ValueProposition metadata={props.metadata} metrics={props.metrics} />
      <Testimonials />
    </div>
  );
}

function SparkleMark(props: { className?: string }) {
  return <Sparkles className={props.className} size={34} />;
}

function RibbonText() {
  return (
    <div className="mt-9 inline-flex rotate-[-4deg] rounded-full bg-[#8B5CF6] px-6 py-3 text-sm font-semibold text-white shadow-[0_18px_40px_rgba(139,92,246,0.24)]">
      Capsule your thoughts, bottle your ideas
    </div>
  );
}

function PerfumeHeroArt() {
  const perfumeImage =
    "https://media.istockphoto.com/id/1321363545/id/foto/botol-parfum-kosmetik-diisolasi-dengan-latar-belakang-ungu-wadah-bulat-kaca-dengan-cairan.jpg?s=612x612&w=0&k=20&c=4xTLCfMwomEiBzfYkGrchSiicUxNyv8WivzRZS5NBqA=";

  return (
    <div className="relative mx-auto h-[430px] w-full max-w-[560px]">
      <div className="absolute left-1/2 top-[58px] h-[366px] w-[366px] -translate-x-1/2 rounded-full bg-[#F4EAFE] shadow-[0_34px_90px_rgba(75,22,120,0.14)]" />
      <div className="absolute left-1/2 top-[78px] h-[360px] w-[360px] -translate-x-1/2 overflow-hidden rounded-full bg-[#D8C0E2] shadow-[0_28px_76px_rgba(75,22,120,0.17)] max-sm:h-[310px] max-sm:w-[310px]">
        <img
          src={perfumeImage}
          alt="Purple perfume bottle"
          className="h-full w-full scale-[1.18] object-cover object-[34%_50%]"
        />
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0)_42%,rgba(255,255,255,0.42)_100%)]" />
      </div>
      <div className="absolute left-1/2 top-10 h-[374px] w-[374px] -translate-x-1/2 rounded-full border border-dashed border-[#7C3AED]/35 max-sm:h-[330px] max-sm:w-[330px]" />
      <div className="absolute left-1/2 top-7 -translate-x-1/2 rotate-[8deg] whitespace-nowrap rounded-full bg-white px-9 py-4 text-center font-serif text-[13px] font-semibold uppercase tracking-[0.22em] text-[#6B35A8] shadow-[0_18px_40px_rgba(75,22,120,0.12)]">
        Capsule Your Thoughts
      </div>
      <Sparkles className="absolute right-3 top-[184px] text-[#6D28D9]" size={38} />
      <Sparkles className="absolute left-2 top-[262px] text-[#8B5CF6]" size={30} />
      <div className="absolute bottom-[34px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#4B1678] px-9 py-4 text-sm font-semibold uppercase tracking-[0.22em] text-white shadow-[0_22px_44px_rgba(75,22,120,0.28)]">
        Bottle Your Ideas
      </div>
    </div>
  );
}

function TrendingAccents() {
  const accents = [
    { name: "Woody", desc: "Eksotis & hangat", icon: Leaf, color: "bg-[#E9D5FF]" },
    { name: "Citrus", desc: "Segar & ceria", icon: Citrus, color: "bg-[#F3E8FF]" },
    { name: "Floral", desc: "Manis & anggun", icon: Flower2, color: "bg-[#F5E9FF]" },
    { name: "Vanilla", desc: "Mewah & menenangkan", icon: Sparkles, color: "bg-[#EFE3FF]" },
    { name: "Aquatic", desc: "Bersih & ringan", icon: Waves, color: "bg-[#EEE7FF]" },
  ];

  return (
    <section>
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#5A189A]">Trending Accents</p>
          <h3 className="mt-2 font-serif text-3xl font-semibold text-[#34105F] dark:text-[#F7F0FF]">
            Aroma Terpopuler
          </h3>
        </div>
        <p className="max-w-xl text-sm leading-6 text-[#5C4B6A] dark:text-[#E8DAFF]/70">
          Inspirasi cepat sebelum memilih aroma. Pilih kata kunci ini saat mencoba input aroma bebas.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {accents.map((accent) => {
          const Icon = accent.icon;
          return (
            <article
              key={accent.name}
              className="group rounded-[28px] border border-white/70 bg-white/85 p-5 text-center shadow-[0_18px_45px_rgba(75,22,120,0.12)] transition hover:-translate-y-1 hover:shadow-[0_22px_60px_rgba(75,22,120,0.18)] dark:border-white/10 dark:bg-[#2A1842]"
            >
              <div className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${accent.color} text-[#4B1678]`}>
                <Icon size={32} />
              </div>
              <h4 className="mt-4 font-serif text-2xl font-semibold text-[#34105F] dark:text-[#F7F0FF]">
                {accent.name}
              </h4>
              <p className="mt-2 text-sm text-[#5C4B6A] dark:text-[#E8DAFF]/70">{accent.desc}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function FeaturedPerfumeSection(props: { featured: FeaturedPerfume | null }) {
  if (!props.featured?.Perfume) {
    return null;
  }

  const accords = [
    props.featured["Main Accord 1"],
    props.featured["Main Accord 2"],
    props.featured["Main Accord 3"],
  ].filter(Boolean);

  return (
    <section className="relative overflow-hidden rounded-[38px] bg-[#4B1678] p-6 text-white shadow-[0_28px_80px_rgba(75,22,120,0.26)] sm:p-8 lg:p-10">
      <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div className="relative mx-auto h-72 w-72">
          <div className="absolute inset-3 rounded-full bg-white/15" />
          <div className="absolute bottom-12 left-1/2 h-44 w-28 -translate-x-1/2 rounded-[38px_38px_20px_20px] border border-white/70 bg-gradient-to-b from-white via-[#D8B4FE] to-[#7C3AED]" />
          <div className="absolute left-1/2 top-10 h-16 w-8 -translate-x-1/2 rounded-t-xl bg-white/80" />
          <Sparkles className="absolute right-8 top-16 text-white/80" size={34} />
          <Sparkles className="absolute bottom-14 left-8 text-white/65" size={24} />
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#E9D5FF]">Fragrance of the Week</p>
          <h3 className="mt-3 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
            {props.featured.Perfume}
          </h3>
          <p className="mt-3 text-lg text-white/80">{props.featured.Brand} • {props.featured.Gender} • Rating {props.featured["Rating Value"]}</p>
          <p className="mt-5 max-w-2xl leading-8 text-white/78">
            Sorotan parfum dengan rating tertinggi dari koleksi SelarasWangi. Karakter aromanya
            memadukan {accords.join(", ") || "accords dominan"} dengan notes seperti {props.featured["Top Notes"] || "aroma pembuka"}.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {accords.map((accord) => (
              <span key={accord} className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white">
                {accord}
              </span>
            ))}
          </div>
          {props.featured.url ? (
            <a
              href={props.featured.url}
              target="_blank"
              rel="noreferrer"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-semibold text-[#4B1678]"
            >
              More Info / Kunjungi Web
              <ExternalLink size={16} />
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ValueProposition(props: { metadata: Metadata; metrics: Metrics }) {
  const values = [
    {
      icon: Sparkles,
      title: "Pencocokan Cerdas",
      text: "Sistem membaca notes dan accords untuk mencocokkan karakter aroma yang paling dekat dengan preferensimu.",
      stat: `${props.metrics.mean_best_similarity_percent?.toFixed(2) || "-"}% rata-rata keselarasan`,
    },
    {
      icon: Database,
      title: "20.000+ Koleksi Parfum",
      text: "Menjelajahi ribuan varian dari brand lokal hingga internasional dalam satu katalog aroma.",
      stat: `${props.metadata.total_rows.toLocaleString("id-ID")} parfum pilihan`,
    },
    {
      icon: Users,
      title: "Bebas Bias Gender",
      text: "Temukan wangi untuk women, men, atau unisex sesuai preferensi dan aktivitasmu.",
      stat: "Gender + aktivitas",
    },
  ];

  return (
    <section>
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#5A189A]">Why SelarasWangi</p>
        <h3 className="mt-2 font-serif text-3xl font-semibold text-[#34105F] dark:text-[#F7F0FF]">
          Kenapa Memilih SelarasWangi?
        </h3>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {values.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.title} className="rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_18px_45px_rgba(75,22,120,0.12)] dark:border-white/10 dark:bg-[#2A1842]">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EFE3FF] text-[#4B1678]">
                <Icon size={24} />
              </div>
              <h4 className="mt-5 font-serif text-2xl font-semibold text-[#34105F] dark:text-[#F7F0FF]">{item.title}</h4>
              <p className="mt-3 leading-7 text-[#5C4B6A] dark:text-[#E8DAFF]/72">{item.text}</p>
              <p className="mt-5 rounded-full bg-[#F5EFFF] px-4 py-2 text-sm font-semibold text-[#5A189A] dark:bg-white/10 dark:text-[#E8DAFF]">
                {item.stat}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Testimonials() {
  const testimonials = [
    ["Sarah, Jakarta", "Awalnya bingung cari dupe parfum mahal, setelah pakai SelarasWangi aku dapat rekomendasi yang vibe-nya mirip banget."],
    ["Nadia, Bandung", "Input aroma vanilla rose langsung keluar pilihan yang lebih personal. Tampilannya juga enak untuk dipakai presentasi."],
    ["Raka, Surabaya", "Filter aktivitasnya membantu. Untuk kerja aku dapat rekomendasi yang clean dan tidak terlalu menyengat."],
  ];

  return (
    <section className="rounded-[34px] bg-[#7C3AED] p-6 text-white shadow-[0_25px_70px_rgba(124,58,237,0.24)] sm:p-8">
      <h3 className="font-serif text-3xl font-semibold">What Our Community Says</h3>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {testimonials.map(([name, quote]) => (
          <article key={name} className="rounded-[24px] border border-white/15 bg-white/10 p-5 backdrop-blur">
            <Sparkles className="text-white/70" size={22} />
            <p className="mt-4 leading-7 text-white/82">"{quote}"</p>
            <p className="mt-5 font-semibold text-white">{name}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function AboutView() {
  const variables = [
    "Perfume",
    "Brand",
    "Gender",
    "Rating Value",
    "Year",
    "Top Notes",
    "Middle Notes",
    "Base Notes",
    "Main Accord 1",
    "Main Accord 2",
    "Main Accord 3",
    "Main Accord 4",
    "Main Accord 5",
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="rounded-lg border border-black/10 bg-white p-7 shadow-sm dark:border-white/10 dark:bg-[#2A1842]">
        <h2 className="font-serif text-3xl font-semibold">Business Understanding</h2>
        <p className="mt-5 leading-8 text-black/68 dark:text-[#F3ECFF]/74">
          Pemilihan parfum adalah keputusan yang sangat personal karena aroma melekat pada
          identitas, suasana hati, aktivitas, dan kesan yang ingin dibangun pengguna. Katalog
          Fragrantica memuat ribuan parfum dengan kombinasi notes dan accords yang beragam,
          sehingga pencarian manual mudah memicu paradox of choice.
        </p>
        <p className="mt-4 leading-8 text-black/68 dark:text-[#F3ECFF]/74">
          SelarasWangi menyederhanakan proses tersebut dengan content-based filtering. Sistem
          membandingkan karakter aroma parfum lalu menghitung kemiripannya agar rekomendasi
          terasa lebih relevan dengan preferensi pengguna.
        </p>
      </section>

      <section className="rounded-lg border border-black/10 bg-white p-7 shadow-sm dark:border-white/10 dark:bg-[#2A1842]">
        <h2 className="font-serif text-3xl font-semibold">Data Understanding</h2>
        <p className="mt-5 leading-8 text-black/68 dark:text-[#F3ECFF]/74">
          Koleksi data menggunakan variabel identitas parfum, rating, tahun rilis, serta komponen
          aroma. Notes dan main accords digabung sebagai metadata aroma untuk membentuk fitur
          teks yang dipakai untuk membaca kedekatan karakter aroma.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {variables.map((variable) => (
            <span
              key={variable}
              className="rounded-full border border-black/10 bg-[#F8F5FF] px-3 py-1 text-sm text-black/72 dark:border-white/10 dark:bg-[#1B102B] dark:text-[#F3ECFF]/78"
            >
              {variable}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

function EdaView(props: {
  minRating: number;
  setMinRating: (value: number) => void;
  topN: number;
  setTopN: (value: number) => void;
  yearRange: [number, number];
  setYearRange: (value: [number, number]) => void;
  metadata: Metadata;
  summary: Summary;
  preview: PreviewRow[];
  brandEntries: [string, number][];
  genderEntries: [string, number][];
  ratingEntries: [string, number][];
  yearEntries: [string, number][];
  accordEntries: [string, number][];
  metrics: Metrics;
}) {
  const maxBrand = Math.max(...props.brandEntries.map((entry) => entry[1]), 1);
  const maxGender = Math.max(...props.genderEntries.map((entry) => entry[1]), 1);
  const maxRating = Math.max(...props.ratingEntries.map((entry) => entry[1]), 1);
  const maxYear = Math.max(...props.yearEntries.map((entry) => entry[1]), 1);
  const maxAccord = Math.max(...props.accordEntries.map((entry) => entry[1]), 1);

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 rounded-lg border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#2A1842] lg:grid-cols-3">
        <Slider label="Minimum Rating Value" value={props.minRating} min={0} max={5} step={0.1} onChange={props.setMinRating} />
        <YearRangeSlider metadata={props.metadata} yearRange={props.yearRange} setYearRange={props.setYearRange} />
        <Slider label="Jumlah Rekomendasi Top-N" value={props.topN} min={5} max={20} step={1} onChange={props.setTopN} />
      </section>

      <div className="rounded-lg border border-black/10 bg-white p-5 text-sm text-black/65 shadow-sm dark:border-white/10 dark:bg-[#2A1842] dark:text-[#F3ECFF]/70">
        Data terfilter: <strong className="text-[#5A189A]">{props.summary.total_rows.toLocaleString("id-ID")}</strong> parfum
      </div>

      <MetricGrid metrics={props.metrics} />

      <section className="grid gap-5 lg:grid-cols-2">
        <ChartPanel title="Distribusi Gender" entries={props.genderEntries} max={maxGender} />
        <ChartPanel title="Top Brands" entries={props.brandEntries} max={maxBrand} />
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <ChartPanel title="Distribusi Rating" entries={props.ratingEntries} max={maxRating} />
        <ChartPanel title="Tren Tahun Terbaru" entries={props.yearEntries} max={maxYear} />
        <ChartPanel title="Top Main Accords" entries={props.accordEntries} max={maxAccord} />
      </section>

      <VariableGuide />

      <DataTable preview={props.preview} />
    </div>
  );
}

function RecommendationView(props: {
  metadata: Metadata;
  inputType: InputType;
  setInputType: (value: InputType) => void;
  preferredGender: PreferredGender;
  setPreferredGender: (value: PreferredGender) => void;
  activity: Activity;
  setActivity: (value: Activity) => void;
  selectedPerfume: string;
  setSelectedPerfume: (value: string) => void;
  perfumeSearch: string;
  setPerfumeSearch: (value: string) => void;
  perfumeOptions: string[];
  handlePerfumeSearch: () => void;
  aromaQuery: string;
  setAromaQuery: (value: string) => void;
  topN: number;
  minRating: number;
  yearRange: [number, number];
  recommendations: Recommendation[];
  hasSearched: boolean;
  loading: boolean;
  handleRecommendation: () => void;
  resetRecommendation: () => void;
}) {
  return (
    <div className="grid gap-6">
      <section className="rounded-lg border border-black/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#2A1842]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl font-semibold">Temukan Wangimu</h2>
            <p className="mt-3 text-black/65 dark:text-[#F3ECFF]/70">
              Pilih parfum acuan atau tuliskan karakter aroma yang kamu impikan, lalu biarkan
              sistem menghitung keselarasan aromanya.
            </p>
          </div>
          <div className="rounded-lg bg-[#F8F5FF] px-4 py-3 text-sm text-black/65 dark:bg-[#1B102B] dark:text-[#F3ECFF]/70">
            Top-N {props.topN} | Rating {props.minRating.toFixed(1)} | Tahun {props.yearRange[0]}-{props.yearRange[1]}
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div>
            <p className="text-sm font-semibold">Metode Input</p>
            <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-black/5 p-1 dark:bg-white/5">
              <button
                className={`rounded-md px-3 py-2 text-sm font-semibold transition ${props.inputType === "perfume" ? "bg-[#5A189A] text-white" : "text-black/70 dark:text-[#F3ECFF]/74"}`}
                onClick={() => props.setInputType("perfume")}
              >
                Pilih Favorit
              </button>
              <button
                className={`rounded-md px-3 py-2 text-sm font-semibold transition ${props.inputType === "aroma" ? "bg-[#5A189A] text-white" : "text-black/70 dark:text-[#F3ECFF]/74"}`}
                onClick={() => props.setInputType("aroma")}
              >
                Ketik Aroma
              </button>
            </div>
          </div>

          <label className="block text-sm font-semibold">
            Untuk Siapa?
            <select
              className="mt-2 w-full rounded-lg border border-black/10 bg-white px-3 py-3 text-sm text-[#1A1A1A] outline-none transition focus:border-[#5A189A] dark:border-white/10 dark:bg-[#1B102B] dark:text-[#F3ECFF]"
              value={props.preferredGender}
              onChange={(event) => props.setPreferredGender(event.target.value as PreferredGender)}
            >
              {genderOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold">
            Aktivitas / Momen
            <select
              className="mt-2 w-full rounded-lg border border-black/10 bg-white px-3 py-3 text-sm text-[#1A1A1A] outline-none transition focus:border-[#5A189A] dark:border-white/10 dark:bg-[#1B102B] dark:text-[#F3ECFF]"
              value={props.activity}
              onChange={(event) => props.setActivity(event.target.value as Activity)}
            >
              {activityOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <span className="mt-2 block text-xs font-normal leading-5 text-black/55 dark:text-[#F3ECFF]/55">
              {activityOptions.find((option) => option.value === props.activity)?.helper}
            </span>
          </label>
        </div>

        <div className="mt-4 rounded-lg border border-black/10 bg-[#F8F5FF] p-4 text-sm leading-6 text-black/62 dark:border-white/10 dark:bg-[#1B102B] dark:text-[#F3ECFF]/66">
          Gender dipakai sebagai filter kandidat. Aktivitas membantu sistem memahami suasana
          pemakaian, lalu rekomendasi tetap dihitung dari kedekatan karakter aroma.
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">

          {props.inputType === "perfume" ? (
            <div className="grid gap-3">
              <label className="block text-sm font-semibold">
                Cari Nama Parfum
                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
                  <input
                    className="w-full rounded-lg border border-black/10 bg-white px-3 py-3 text-sm text-[#1A1A1A] outline-none transition placeholder:text-black/40 focus:border-[#5A189A] dark:border-white/10 dark:bg-[#1B102B] dark:text-[#F3ECFF] dark:placeholder:text-white/35"
                    value={props.perfumeSearch}
                    onChange={(event) => props.setPerfumeSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        props.handlePerfumeSearch();
                      }
                    }}
                    placeholder="Contoh: floratta, oud, vanilla"
                  />
                  <button
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-black/10 bg-[#F8F5FF] px-4 py-3 text-sm font-semibold transition hover:border-[#5A189A] dark:border-white/10 dark:bg-[#1B102B]"
                    onClick={props.handlePerfumeSearch}
                  >
                    <Search size={16} />
                    Cari
                  </button>
                </div>
              </label>
              <label className="block text-sm font-semibold">
                Pilih dari Hasil Pencarian
                <select
                  className="mt-2 w-full rounded-lg border border-black/10 bg-white px-3 py-3 text-sm text-[#1A1A1A] outline-none transition focus:border-[#5A189A] dark:border-white/10 dark:bg-[#1B102B] dark:text-[#F3ECFF]"
                  value={props.selectedPerfume}
                  onChange={(event) => props.setSelectedPerfume(event.target.value)}
                >
                  {props.perfumeOptions.length === 0 ? (
                    <option>Parfum tidak ditemukan</option>
                  ) : (
                    props.perfumeOptions.map((name) => <option key={name}>{name}</option>)
                  )}
                </select>
              </label>
            </div>
          ) : (
            <label className="block text-sm font-semibold">
              Ketik Karakter Aroma Impianmu
              <input
                className="mt-2 w-full rounded-lg border border-black/10 bg-white px-3 py-3 text-sm text-[#1A1A1A] outline-none transition placeholder:text-black/40 focus:border-[#5A189A] dark:border-white/10 dark:bg-[#1B102B] dark:text-[#F3ECFF] dark:placeholder:text-white/35"
                value={props.aromaQuery}
                onChange={(event) => props.setAromaQuery(event.target.value)}
                placeholder="vanilla soft rose woody fresh"
              />
            </label>
          )}

          <button
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#5A189A] px-5 font-semibold text-white shadow-[0_12px_28px_rgba(184,138,68,0.25)] transition hover:bg-[#4B1678] disabled:cursor-not-allowed disabled:opacity-60"
            onClick={props.handleRecommendation}
            disabled={props.loading || !props.metadata.has_real_data || (props.inputType === "aroma" && !props.aromaQuery.trim())}
          >
            <Search size={18} />
            {props.loading ? "Mencari..." : "Cari Keselarasan Aroma"}
          </button>
        </div>
      </section>

      {!props.hasSearched ? (
        <div className="rounded-lg border border-dashed border-black/15 bg-white p-8 text-center text-black/60 dark:border-white/15 dark:bg-[#2A1842] dark:text-[#F3ECFF]/65">
          Hasil rekomendasi akan muncul dalam grid parfum setelah pencarian dijalankan.
        </div>
      ) : props.recommendations.length === 0 ? (
        <div className="rounded-lg border border-black/10 bg-white p-8 text-center text-black/60 dark:border-white/10 dark:bg-[#2A1842] dark:text-[#F3ECFF]/65">
          Belum ada parfum yang cocok dengan input dan filter saat ini.
          <ResetButton resetRecommendation={props.resetRecommendation} />
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {props.recommendations.map((item, index) => (
              <article
                key={`${item.Perfume}-${index}`}
                className="relative overflow-hidden rounded-[30px] border border-white/70 bg-white p-6 shadow-[0_22px_60px_rgba(75,22,120,0.14)] dark:border-white/10 dark:bg-[#2A1842] dark:shadow-none"
              >
                <Sparkles className="absolute bottom-5 right-5 text-[#7C3AED]/20" size={54} />
                <div className="flex items-start justify-between gap-4">
                  <p className="rounded-full bg-[#F8F5FF] px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#4B1678]/70 dark:bg-[#1B102B] dark:text-[#F3ECFF]/70">
                    {item.Gender}
                  </p>
                  <div className="text-right">
                    <p className="font-serif text-5xl font-semibold leading-none text-[#5A189A]/80">
                      {item["Similarity Score"].toFixed(0)}%
                    </p>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#4B1678]/55 dark:text-[#F3ECFF]/58">Selaras</p>
                  </div>
                </div>
                <h3 className="mt-8 font-serif text-3xl font-semibold leading-tight text-[#34105F] dark:text-[#F7F0FF]">{item.Perfume}</h3>
                <p className="mt-2 text-sm font-medium text-[#5A189A]">{item.Brand}</p>
                <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <InfoBlock label="Rating" value={String(item["Rating Value"])} />
                  <InfoBlock label="Tahun" value={String(item.Year)} />
                </div>
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="relative mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4B1678] px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_32px_rgba(75,22,120,0.22)]"
                  >
                    More Info / Kunjungi Web
                    <ExternalLink size={16} />
                  </a>
                ) : null}
              </article>
            ))}
          </section>
          <ResetButton resetRecommendation={props.resetRecommendation} />
        </>
      )}
    </div>
  );
}

function StatusPill(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-black/10 bg-[#F8F5FF] px-4 py-3 dark:border-white/10 dark:bg-[#1B102B]">
      <p className="text-xs uppercase tracking-[0.16em]">{props.label}</p>
      <p className="mt-1 font-semibold text-[#1A1A1A] dark:text-[#F3ECFF]">{props.value}</p>
    </div>
  );
}

function MetricGrid(props: { metrics: Metrics }) {
  const items = [
    ["Koleksi Terpilih", props.metrics.total_rows?.toLocaleString("id-ID") || "-"],
    ["Data Pembelajaran", props.metrics.train_rows?.toLocaleString("id-ID") || "-"],
    ["Data Pengujian", props.metrics.test_rows?.toLocaleString("id-ID") || "-"],
    [
      "Rata-rata Selaras",
      props.metrics.mean_best_similarity_percent !== undefined
        ? `${props.metrics.mean_best_similarity_percent.toFixed(2)}%`
        : "-",
    ],
    [
      "Median Selaras",
      props.metrics.median_best_similarity_percent !== undefined
        ? `${props.metrics.median_best_similarity_percent.toFixed(2)}%`
        : "-",
    ],
    [
      "Cakupan Rekomendasi",
      props.metrics.coverage_at_20_percent !== undefined
        ? `${(props.metrics.coverage_at_20_percent * 100).toFixed(0)}%`
        : "-",
    ],
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="rounded-lg border border-black/10 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#2A1842]"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-black/48 dark:text-[#F3ECFF]/48">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold text-[#5A189A]">{value}</p>
        </div>
      ))}
    </section>
  );
}

function VariableGuide() {
  const variables = [
    ["Perfume", "Nama parfum yang menjadi item utama rekomendasi."],
    ["Brand", "Merek atau rumah parfum pembuat produk."],
    ["Gender", "Segmentasi parfum: women, men, atau unisex."],
    ["Rating Value", "Nilai penilaian pengguna Fragrantica, dipakai juga sebagai filter kualitas."],
    ["Year", "Tahun rilis parfum untuk membaca konteks tren dan era aroma."],
    ["Top Notes", "Aroma pembuka yang paling cepat tercium saat parfum disemprotkan."],
    ["Middle Notes", "Aroma inti atau heart notes setelah top notes mulai mereda."],
    ["Base Notes", "Aroma dasar yang paling lama bertahan di kulit atau pakaian."],
    ["Main Accord 1-5", "Karakter aroma dominan seperti woody, floral, vanilla, fresh, atau musky."],
  ];

  return (
    <section className="rounded-lg border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#2A1842]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-serif text-2xl font-semibold">Makna Variabel Aroma</h3>
          <p className="mt-2 text-sm leading-6 text-black/62 dark:text-[#F3ECFF]/66">
            Kolom notes dan accords adalah inti rekomendasi karena menggambarkan lapisan aroma
            yang membuat tiap parfum terasa unik.
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {variables.map(([name, description]) => (
          <article key={name} className="rounded-lg bg-[#F8F5FF] p-4 dark:bg-[#1B102B]">
            <h4 className="font-semibold text-[#5A189A]">{name}</h4>
            <p className="mt-2 text-sm leading-6 text-black/64 dark:text-[#F3ECFF]/68">{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-sm font-semibold">
      <span className="flex items-center justify-between gap-3">
        {props.label}
        <strong className="text-[#5A189A]">{props.value}</strong>
      </span>
      <input
        className="mt-3 w-full accent-[#5A189A]"
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(event) => props.onChange(Number(event.target.value))}
      />
    </label>
  );
}

function YearRangeSlider(props: {
  metadata: Metadata;
  yearRange: [number, number];
  setYearRange: (value: [number, number]) => void;
}) {
  const minLimit = props.metadata.min_year;
  const maxLimit = props.metadata.max_year;

  return (
    <div className="text-sm font-semibold">
      <span className="flex items-center justify-between gap-3">
        Rentang Tahun Rilis
        <strong className="text-[#5A189A]">
          {props.yearRange[0]} - {props.yearRange[1]}
        </strong>
      </span>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <input
          className="w-full accent-[#5A189A]"
          type="range"
          min={minLimit}
          max={maxLimit}
          step={1}
          value={props.yearRange[0]}
          onChange={(event) => {
            const value = Math.min(Number(event.target.value), props.yearRange[1]);
            props.setYearRange([value, props.yearRange[1]]);
          }}
        />
        <input
          className="w-full accent-[#5A189A]"
          type="range"
          min={minLimit}
          max={maxLimit}
          step={1}
          value={props.yearRange[1]}
          onChange={(event) => {
            const value = Math.max(Number(event.target.value), props.yearRange[0]);
            props.setYearRange([props.yearRange[0], value]);
          }}
        />
      </div>
    </div>
  );
}

function ChartPanel(props: { title: string; entries: [string, number][]; max: number }) {
  return (
    <section className="rounded-lg border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#2A1842]">
      <h3 className="font-serif text-2xl font-semibold">{props.title}</h3>
      <div className="mt-5 grid gap-3">
        {props.entries.length === 0 ? (
          <p className="text-sm text-black/60 dark:text-[#F3ECFF]/65">Data belum tersedia.</p>
        ) : (
          props.entries.map(([label, value]) => (
            <div key={label} className="grid gap-1">
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate">{label}</span>
                <span className="text-black/60 dark:text-[#F3ECFF]/65">{value}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[#7C3AED]"
                  style={{ width: `${Math.max((value / props.max) * 100, 4)}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function DataTable(props: { preview: PreviewRow[] }) {
  return (
    <section className="overflow-hidden rounded-lg border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#2A1842]">
      <div className="border-b border-black/10 px-5 py-4 dark:border-white/10">
        <h3 className="font-serif text-2xl font-semibold">Preview Data</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-black/5 text-black/60 dark:bg-white/5 dark:text-[#F3ECFF]/65">
            <tr>
              <th className="px-5 py-3">Perfume</th>
              <th className="px-5 py-3">Brand</th>
              <th className="px-5 py-3">Gender</th>
              <th className="px-5 py-3">Rating</th>
              <th className="px-5 py-3">Year</th>
            </tr>
          </thead>
          <tbody>
            {props.preview.length === 0 ? (
              <tr>
                <td className="px-5 py-5 text-black/60 dark:text-[#F3ECFF]/65" colSpan={5}>
                  Koleksi belum tersedia atau filter belum menemukan parfum yang sesuai.
                </td>
              </tr>
            ) : (
              props.preview.map((row, index) => (
                <tr key={`${row.Perfume}-${index}`} className="border-t border-black/10 dark:border-white/10">
                  <td className="px-5 py-3 font-semibold">{row.Perfume}</td>
                  <td className="px-5 py-3">{row.Brand}</td>
                  <td className="px-5 py-3">{row.Gender}</td>
                  <td className="px-5 py-3">{row["Rating Value"]}</td>
                  <td className="px-5 py-3">{row.Year}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function InfoBlock(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[#F8F5FF] p-3 dark:bg-[#1B102B]">
      <p className="text-xs uppercase tracking-[0.14em] text-black/48 dark:text-[#F3ECFF]/48">{props.label}</p>
      <p className="mt-1 font-semibold">{props.value}</p>
    </div>
  );
}

function ResetButton(props: { resetRecommendation: () => void }) {
  return (
    <div className="mt-2 flex justify-center">
      <button
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-black/10 bg-white px-5 py-3 font-semibold text-[#1A1A1A] shadow-sm transition hover:border-[#5A189A] dark:border-white/10 dark:bg-[#2A1842] dark:text-[#F3ECFF]"
        onClick={props.resetRecommendation}
      >
        <RefreshCcw size={18} />
        Mau Cek Parfum Lain?
      </button>
    </div>
  );
}

function SiteFooter(props: { setActiveMenu: (value: MenuKey) => void }) {
  const navItems: { label: string; key: MenuKey }[] = [
    { label: "Beranda", key: "home" },
    { label: "Jelajahi Data", key: "eda" },
    { label: "Panduan", key: "about" },
    { label: "Temukan Wangimu", key: "recommendation" },
  ];

  return (
    <footer className="relative left-1/2 mt-14 w-screen -translate-x-1/2 overflow-hidden border-t border-white/70 bg-white/88 px-4 py-10 shadow-[0_-18px_70px_rgba(75,22,120,0.1)] dark:border-white/10 dark:bg-[#2A1842]/95 sm:px-6 lg:px-8">
      <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#D8B4FE]/35 blur-3xl" />
      <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-4">
        <div className="md:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#5A189A] dark:text-[#D8B4FE]">
            SelarasWangi
          </p>
          <h3 className="mt-2 font-serif text-3xl font-semibold text-[#34105F] dark:text-[#F7F0FF]">
            Bottle Your Scent
          </h3>
          <p className="mt-3 text-sm leading-6 text-[#5C4B6A] dark:text-[#E8DAFF]/72">
            Capsule your thoughts, bottle your ideas. Temukan aroma yang paling selaras dengan dirimu.
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-[#34105F] dark:text-[#F7F0FF]">Navigasi</h4>
          <div className="mt-4 grid gap-2">
            {navItems.map((item) => (
              <button
                key={item.key}
                className="text-left text-sm text-[#5C4B6A] transition hover:text-[#4B1678] dark:text-[#E8DAFF]/72 dark:hover:text-white"
                onClick={() => props.setActiveMenu(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-[#34105F] dark:text-[#F7F0FF]">Kontak</h4>
          <div className="mt-4 flex gap-3">
            <a className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1E9FF] text-[#4B1678] dark:bg-white/10 dark:text-[#F3ECFF]" href="#" aria-label="Instagram">
              <Instagram size={18} />
            </a>
            <a className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1E9FF] text-[#4B1678] dark:bg-white/10 dark:text-[#F3ECFF]" href="#" aria-label="GitHub">
              <Github size={18} />
            </a>
            <a className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1E9FF] text-[#4B1678] dark:bg-white/10 dark:text-[#F3ECFF]" href="mailto:hello@selaraswangi.local" aria-label="Email">
              <Mail size={18} />
            </a>
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-[#34105F] dark:text-[#F7F0FF]">Demo Project</h4>
          <p className="mt-4 text-sm leading-6 text-[#5C4B6A] dark:text-[#E8DAFF]/72">
            Dibangun sebagai demo sistem rekomendasi parfum berbasis kedekatan karakter aroma.
          </p>
          <p className="mt-4 text-sm font-semibold text-[#4B1678] dark:text-[#D8B4FE]">
            © 2026 SelarasWangi. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}


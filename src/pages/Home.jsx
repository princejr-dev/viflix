import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Film,
  CheckCircle2,
  Tv,
  Plus,
  X,
  LogIn,
  LogOut,
  Loader2,
  Compass,
  Library,
  Heart,
  Clock,
  PauseCircle,
  XCircle,
  Search,
} from "lucide-react";
import DramaCard from "../components/DramaCard";
import { useAuth, useLibrary, STATUS_CONFIG } from "../context/contexts";

function getValidCachedDramas() {
  const cached = localStorage.getItem("viflix_cached_250_v2");
  if (!cached) return null;

  try {
    const { data, timestamp } = JSON.parse(cached);
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    if (Date.now() - timestamp < ONE_DAY_MS) {
      return data;
    }
  } catch (error) {
    console.error("Cache TMDB invalide :", error);
  }
  return null;
}

const STATUS_ICONS = {
  plan_to_watch: Clock,
  watching: Tv,
  completed: CheckCircle2,
  paused: PauseCircle,
  dropped: XCircle,
};

const VALID_TABS = new Set([
  "all",
  "library",
  "favorites",
  "plan_to_watch",
  "watching",
  "completed",
  "paused",
  "dropped",
]);

export default function Home() {
  const { user, authLoading, logout } = useAuth();
  const { libraryMap, libraryList, isMigrating, upsertDrama } = useLibrary();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Persistance de l'onglet dans l'URL (?tab=completed) pour survivre à la navigation
  const rawTab = searchParams.get("tab");
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "all";

  const selectTab = (nextTab) => {
    // Remet en haut lorsqu'on change volontairement d'onglet
    sessionStorage.setItem(`viflix_scroll_pos_${nextTab}`, "0");
    window.scrollTo(0, 0);
    if (nextTab === "all") {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: nextTab }, { replace: true });
    }
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [dramas, setDramas] = useState(() => getValidCachedDramas() || []);
  const [isLoading, setIsLoading] = useState(() => !getValidCachedDramas());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalQuery, setModalQuery] = useState("");
  const [modalResults, setModalResults] = useState([]);
  const [isModalLoading, setIsModalLoading] = useState(false);

  // Modale de confirmation de déconnexion
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const apiKey = import.meta.env.VITE_TMDB_API_KEY;

  // Sauvegarde de la position de scroll propre à l'onglet actif
  useEffect(() => {
    const scrollKey = `viflix_scroll_pos_${activeTab}`;
    const handleScroll = () => {
      sessionStorage.setItem(scrollKey, window.scrollY.toString());
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [activeTab]);

  // Restauration de la position de scroll de l'onglet actif au retour depuis DramaDetail
  useLayoutEffect(() => {
    if (!isLoading) {
      const savedPosition = sessionStorage.getItem(
        `viflix_scroll_pos_${activeTab}`,
      );
      window.scrollTo(0, savedPosition ? parseInt(savedPosition, 10) : 0);
    }
  }, [isLoading, activeTab]);

  useEffect(() => {
    if (searchQuery.trim() !== "") {
      document.title = `Recherche : "${searchQuery}" - VIFLIX`;
      return;
    }

    const tabTitles = {
      all: "K-drama découvertes - VIFLIX",
      library: "Ma bibliothèque - VIFLIX",
      favorites: "Mes favoris - VIFLIX",
      plan_to_watch: "À voir - VIFLIX",
      watching: "En cours - VIFLIX",
      completed: "Terminés - VIFLIX",
      paused: "En pause - VIFLIX",
      dropped: "Abandonnés - VIFLIX",
    };

    document.title = tabTitles[activeTab] || "K-drama découvertes - VIFLIX";
  }, [activeTab, searchQuery]);

  // Chargement Top 250 (cache 24h) ou Recherche TMDB
  useEffect(() => {
    async function fetchKdramas() {
      if (searchQuery.trim() !== "") {
        setIsLoading(true);
        try {
          const url = `https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&language=fr-FR&query=${encodeURIComponent(
            searchQuery,
          )}&page=1`;
          const reponse = await fetch(url);
          const data = await reponse.json();
          setDramas(data.results || []);
        } catch (error) {
          console.error("Erreur de recherche :", error);
        } finally {
          setIsLoading(false);
        }
        return;
      }

      const existingCache = getValidCachedDramas();
      if (existingCache) {
        setDramas(existingCache);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const pageNumbers = Array.from({ length: 13 }, (_, i) => i + 1);
        const requests = pageNumbers.map((page) =>
          fetch(
            `https://api.themoviedb.org/3/discover/tv?api_key=${apiKey}&language=fr-FR&with_original_language=ko&first_air_date.gte=2021-01-01&first_air_date.lte=2026-12-31&sort_by=popularity.desc&vote_count.gte=30&page=${page}`,
          ).then((res) => res.json()),
        );

        const pagesData = await Promise.all(requests);
        const allFetched = pagesData.flatMap((data) => data.results || []);
        const top250 = allFetched.slice(0, 250);

        localStorage.setItem(
          "viflix_cached_250_v2",
          JSON.stringify({ timestamp: Date.now(), data: top250 }),
        );
        setDramas(top250);
      } catch (error) {
        console.error("Erreur TMDB :", error);
      } finally {
        setIsLoading(false);
      }
    }

    if (apiKey) {
      fetchKdramas();
    }
  }, [searchQuery, apiKey]);

  // Recherche dans la modale
  useEffect(() => {
    if (!modalQuery.trim()) return;

    const timer = setTimeout(async () => {
      setIsModalLoading(true);
      try {
        const url = `https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&language=fr-FR&query=${encodeURIComponent(
          modalQuery,
        )}`;
        const reponse = await fetch(url);
        const data = await reponse.json();
        setModalResults(data.results || []);
      } catch (error) {
        console.error("Erreur modale TMDB :", error);
      } finally {
        setIsModalLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [modalQuery, apiKey]);

  const handleAddFromTMDB = async (selectedDrama) => {
    await upsertDrama(selectedDrama, { status: "plan_to_watch" });
    setIsModalOpen(false);
    setModalQuery("");
    setModalResults([]);
  };

  const confirmLogout = async () => {
    setIsLogoutModalOpen(false);
    await logout();
    navigate("/");
  };

  const normalizedLibraryForList = libraryList.map((item) => ({
    ...item,
    id: item.tmdbId,
  }));

  const combinedSource =
    activeTab === "all" && searchQuery === ""
      ? [...normalizedLibraryForList, ...dramas]
      : searchQuery !== ""
        ? dramas
        : normalizedLibraryForList;

  const uniqueDramas = Array.from(
    new Map(
      combinedSource.map((item) => [Number(item.id || item.tmdbId), item]),
    ).values(),
  );

  if (activeTab !== "all" || searchQuery !== "") {
    uniqueDramas.sort((a, b) => {
      const titleA = (a.name || a.title || "").toLowerCase();
      const titleB = (b.name || b.title || "").toLowerCase();
      return titleA.localeCompare(titleB, "fr", { sensitivity: "base" });
    });
  }

  const filteredDramas = uniqueDramas.filter((drama) => {
    const id = Number(drama.id || drama.tmdbId);
    const entry = libraryMap[id];

    if (activeTab === "all") return true;
    if (activeTab === "library") return Boolean(entry);
    if (activeTab === "favorites") return Boolean(entry?.isFavorite);
    return entry?.status === activeTab;
  });

  const countInLibrary = libraryList.length;
  const countWatching = libraryList.filter(
    (d) => d.status === "watching",
  ).length;
  const countCompleted = libraryList.filter(
    (d) => d.status === "completed",
  ).length;
  const countFavorites = libraryList.filter((d) => d.isFavorite).length;

  const sectionTitle = {
    all: searchQuery
      ? `Résultats pour "${searchQuery}"`
      : "Explorer le catalogue K-Drama",
    library: "Toute ma bibliothèque",
    favorites: "Mes dramas favoris",
    plan_to_watch: "À voir",
    watching: "En cours de visionnage",
    completed: "Dramas terminés",
    paused: "En pause",
    dropped: "Abandonnés",
  }[activeTab];

  return (
    <div className="min-h-screen bg-[#09090d] text-white font-sans flex">
      {/* ================= SIDEBAR DESKTOP (Fixe 256px) ================= */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#101015]/95 border-r border-white/[0.08] z-40">
        <div className="px-6 py-6 border-b border-white/[0.08] flex items-center justify-between">
          <button
            onClick={() => {
              selectTab("all");
              setSearchQuery("");
            }}
            className="text-3xl font-['Bebas_Neue'] tracking-widest text-[#c74545] uppercase cursor-pointer"
          >
            VIFLIX
          </button>
          <span className="text-[11px] font-bold bg-[#c74545]/15 text-[#c74545] border border-[#c74545]/30 px-2.5 py-0.5 rounded-full">
            {countInLibrary}
          </span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">
              Découverte
            </p>
            <button
              onClick={() => {
                selectTab("all");
                setSearchQuery("");
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "all"
                  ? "bg-[#c74545] text-white shadow-md shadow-[#c74545]/20"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/60"
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>Explorer</span>
            </button>

            <button
              onClick={() => selectTab("library")}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "library"
                  ? "bg-[#c74545] text-white shadow-md shadow-[#c74545]/20"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/60"
              }`}
            >
              <span className="flex items-center gap-3">
                <Library className="w-4 h-4" />
                <span>Ma Bibliothèque</span>
              </span>
              <span className="text-xs opacity-80">{countInLibrary}</span>
            </button>

            <button
              onClick={() => selectTab("favorites")}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "favorites"
                  ? "bg-[#c74545] text-white shadow-md shadow-[#c74545]/20"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/60"
              }`}
            >
              <span className="flex items-center gap-3">
                <Heart className="w-4 h-4" />
                <span>Favoris</span>
              </span>
              <span className="text-xs opacity-80">{countFavorites}</span>
            </button>
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">
              Mes Statuts
            </p>
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
              const Icon = STATUS_ICONS[key] || Film;
              const count = libraryList.filter((d) => d.status === key).length;
              const isActive = activeTab === key;

              return (
                <button
                  key={key}
                  onClick={() => selectTab(key)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? "bg-gray-800 text-white border border-white/[0.14]"
                      : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{cfg.label}</span>
                  </span>
                  <span className="text-xs text-gray-500 font-semibold">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-white/[0.08]">
          {!authLoading &&
            (user ? (
              <div className="flex items-center justify-between gap-2 bg-[#09090d]/80 border border-white/[0.08] p-2.5 rounded-2xl">
                <div className="flex items-center gap-2.5 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName}
                      className="w-8 h-8 rounded-full shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#c74545] flex items-center justify-center text-xs font-bold shrink-0">
                      {user.displayName?.[0] || "U"}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {user.displayName}
                    </p>
                    <p className="text-[10px] text-emerald-400">Cloud actif</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsLogoutModalOpen(true)}
                  title="Se déconnecter"
                  className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-gray-800 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="w-full bg-white hover:bg-gray-100 text-gray-950 font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition"
              >
                <LogIn className="w-4 h-4" />
                <span>Se connecter</span>
              </Link>
            ))}
        </div>
      </aside>

      {/* ================= ZONE CONTENU PRINCIPALE ================= */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-8">
        {isMigrating && (
          <div className="bg-[#c74545] text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              Synchronisation de ton ancienne bibliothèque en cours...
            </span>
          </div>
        )}

        <header className="sticky top-0 z-30 bg-[#09090d]/85 backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <button
            onClick={() => selectTab("all")}
            className="lg:hidden text-2xl font-['Bebas_Neue'] tracking-widest text-[#c74545] uppercase shrink-0 cursor-pointer"
          >
            VIFLIX
          </button>

          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Rechercher un K-drama..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#111116] border border-white/[0.08] text-white placeholder-gray-500 pl-10 pr-4 py-2 rounded-full text-sm focus:outline-none focus:border-[#c74545] focus:ring-2 focus:ring-[#c74545]/10 transition"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-[#c74545] hover:bg-[#b33a3a] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-full flex items-center gap-2 transition shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Ajouter</span>
            </button>

            <div className="lg:hidden">
              {!authLoading &&
                (user ? (
                  <button
                    onClick={() => setIsLogoutModalOpen(true)}
                    title="Se déconnecter"
                    className="p-2 bg-[#111116] border border-white/[0.08] rounded-full text-gray-300 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="p-2 bg-white text-gray-950 rounded-full flex items-center justify-center"
                  >
                    <LogIn className="w-4 h-4" />
                  </Link>
                ))}
            </div>
          </div>
        </header>

        <main className="px-4 sm:px-8 py-6 max-w-[1600px] w-full mx-auto space-y-6">
          <section className="grid grid-cols-3 gap-3 sm:gap-4">
            <button
              onClick={() => selectTab("library")}
              className={`p-3.5 sm:p-4 rounded-2xl border text-left flex items-center justify-between transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                activeTab === "library"
                  ? "bg-gray-800/90 border-[#c74545]"
                  : "bg-[#111116]/80 border-white/[0.08] hover:border-white/[0.14]"
              }`}
            >
              <div>
                <p className="text-[11px] sm:text-xs text-gray-400">
                  Bibliothèque
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                  {countInLibrary}
                </p>
              </div>
              <Film className="w-5 h-5 text-gray-400 hidden sm:block" />
            </button>

            <button
              onClick={() => selectTab("watching")}
              className={`p-3.5 sm:p-4 rounded-2xl border text-left flex items-center justify-between transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                activeTab === "watching"
                  ? "bg-sky-950/30 border-sky-500"
                  : "bg-[#111116]/80 border-white/[0.08] hover:border-white/[0.14]"
              }`}
            >
              <div>
                <p className="text-[11px] sm:text-xs text-gray-400">En cours</p>
                <p className="text-xl sm:text-2xl font-extrabold text-sky-400 mt-0.5">
                  {countWatching}
                </p>
              </div>
              <Tv className="w-5 h-5 text-sky-400 hidden sm:block" />
            </button>

            <button
              onClick={() => selectTab("completed")}
              className={`p-3.5 sm:p-4 rounded-2xl border text-left flex items-center justify-between transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                activeTab === "completed"
                  ? "bg-emerald-950/30 border-emerald-500"
                  : "bg-[#111116]/80 border-white/[0.08] hover:border-white/[0.14]"
              }`}
            >
              <div>
                <p className="text-[11px] sm:text-xs text-gray-400">Terminés</p>
                <p className="text-xl sm:text-2xl font-extrabold text-emerald-400 mt-0.5">
                  {countCompleted}
                </p>
              </div>
              <CheckCircle2 className="w-5 h-5 text-emerald-400 hidden sm:block" />
            </button>
          </section>

          <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              onClick={() => selectTab("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                activeTab === "all"
                  ? "bg-[#c74545] text-white"
                  : "bg-[#111116] border border-white/[0.08] text-gray-400"
              }`}
            >
              Explorer
            </button>
            <button
              onClick={() => selectTab("library")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                activeTab === "library"
                  ? "bg-[#c74545] text-white"
                  : "bg-[#111116] border border-white/[0.08] text-gray-400"
              }`}
            >
              Tout ({countInLibrary})
            </button>
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <button
                key={key}
                onClick={() => selectTab(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition ${
                  activeTab === key
                    ? "bg-[#c74545] text-white"
                    : "bg-[#111116] border border-white/[0.08] text-gray-400"
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {sectionTitle}
            </h2>
            <span className="text-xs text-gray-500 font-medium">
              {filteredDramas.length} titre
              {filteredDramas.length > 1 ? "s" : ""}
            </span>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 text-gray-400">
              <div className="w-10 h-10 border-4 border-[#c74545] border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-sm animate-pulse">Chargement des dramas...</p>
            </div>
          ) : filteredDramas.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
              {filteredDramas.map((drama) => {
                const id = Number(drama.id || drama.tmdbId);
                return (
                  <DramaCard
                    key={id}
                    movie={drama}
                    libraryEntry={libraryMap[id] || null}
                    onQuickAdd={(m) =>
                      upsertDrama(m, { status: "plan_to_watch" })
                    }
                  />
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20 bg-[#111116]/50 border border-white/[0.08] rounded-3xl space-y-3">
              <p className="text-gray-300 font-semibold">
                Aucun drama dans cette vue
              </p>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Explore le catalogue ou clique sur le bouton Ajouter pour
                enrichir ta bibliothèque.
              </p>
            </div>
          )}
        </main>
      </div>

      {/* ================= BOTTOM BAR MOBILE (< lg) ================= */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-[#101015]/95 backdrop-blur-md border-t border-white/[0.08] z-40 flex items-center justify-around py-2.5 px-2">
        <button
          onClick={() => selectTab("all")}
          className={`flex flex-col items-center gap-1 text-[11px] font-semibold ${
            activeTab === "all" ? "text-[#c74545]" : "text-gray-400"
          }`}
        >
          <Compass className="w-5 h-5" />
          <span>Explorer</span>
        </button>

        <button
          onClick={() => selectTab("library")}
          className={`flex flex-col items-center gap-1 text-[11px] font-semibold ${
            activeTab === "library" ? "text-[#c74545]" : "text-gray-400"
          }`}
        >
          <Library className="w-5 h-5" />
          <span>Bibliothèque</span>
        </button>

        <button
          onClick={() => selectTab("watching")}
          className={`flex flex-col items-center gap-1 text-[11px] font-semibold ${
            activeTab === "watching" ? "text-[#c74545]" : "text-gray-400"
          }`}
        >
          <Tv className="w-5 h-5" />
          <span>En cours</span>
        </button>

        <button
          onClick={() => selectTab("favorites")}
          className={`flex flex-col items-center gap-1 text-[11px] font-semibold ${
            activeTab === "favorites" ? "text-[#c74545]" : "text-gray-400"
          }`}
        >
          <Heart className="w-5 h-5" />
          <span>Favoris</span>
        </button>
      </nav>

      {/* ================= MODALE CONFIRMATION DÉCONNEXION ================= */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-[380px] overflow-hidden rounded-3xl border border-white/[0.09] bg-[#111116] shadow-[0_25px_80px_rgba(0,0,0,0.65)] animate-in zoom-in-95 duration-200">
            {/* Accent supérieur */}
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#c74545] to-transparent" />

            {/* Fermeture */}
            <button
              onClick={() => setIsLogoutModalOpen(false)}
              aria-label="Fermer"
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-white/[0.06] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="px-7 pb-7 pt-9">
              {/* Texte */}
              <div className="space-y-2">
                <h3 className="text-xl font-semibold tracking-tight text-white">
                  Se déconnecter ?
                </h3>
                <p className="text-sm text-gray-400">
                  Tu seras redirigé vers la page d'accueil et tu devras te
                  reconnecter pour accéder à ta bibliothèque.
                </p>
              </div>

              {/* Séparateur */}
              <div className="my-7 h-px bg-white/[0.07]" />

              {/* Actions */}
              <div className="flex flex-col-reverse gap-2.5">
                <button
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="w-full cursor-pointer rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-sm font-medium text-gray-300 transition hover:border-white/[0.14] hover:bg-white/[0.07] hover:text-white"
                >
                  Annuler
                </button>

                <button
                  onClick={confirmLogout}
                  className="w-full cursor-pointer rounded-xl bg-[#c74545] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#c74545]/10 transition hover:bg-[#b33a3a] active:scale-[0.98]"
                >
                  Accepter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODALE AJOUT TMDB ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#09090d]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#111116] border border-white/[0.08] rounded-2xl w-full max-w-lg p-6 shadow-2xl relative flex flex-col max-h-[80vh]">
            <button
              onClick={() => {
                setIsModalOpen(false);
                setModalQuery("");
                setModalResults([]);
              }}
              className="absolute top-5 right-5 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-4">
              Ajouter un drama
            </h3>

            <input
              type="text"
              autoFocus
              value={modalQuery}
              onChange={(e) => {
                setModalQuery(e.target.value);
                if (!e.target.value.trim()) setModalResults([]);
              }}
              placeholder="Tape le nom du drama..."
              className="w-full bg-[#09090d] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#c74545] mb-4"
            />

            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              {isModalLoading && (
                <p className="text-xs text-gray-400 text-center py-6 animate-pulse">
                  Recherche sur TMDB en cours...
                </p>
              )}

              {!isModalLoading && modalQuery && modalResults.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-6">
                  Aucun drama correspondant trouvé.
                </p>
              )}

              {!isModalLoading &&
                modalResults.map((item) => {
                  const alreadyAdded = Boolean(libraryMap[item.id]);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 bg-[#09090d]/60 border border-white/[0.08] rounded-xl hover:border-white/[0.14] transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.poster_path ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w92${item.poster_path}`}
                            alt={item.name || item.title}
                            className="w-10 h-14 object-cover rounded-lg shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-14 bg-gray-800 rounded-lg flex items-center justify-center shrink-0 text-xs text-gray-500">
                            N/A
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {item.name || item.title}
                          </p>
                          <p className="text-xs text-gray-400">
                            {item.first_air_date
                              ? item.first_air_date.substring(0, 4)
                              : "N/A"}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleAddFromTMDB(item)}
                        disabled={alreadyAdded}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 shrink-0 transition ${
                          alreadyAdded
                            ? "bg-emerald-500/20 text-emerald-400 cursor-default"
                            : "bg-[#c74545] hover:bg-[#b33a3a] text-white cursor-pointer"
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {alreadyAdded ? "Ajouté" : "Ajouter"}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

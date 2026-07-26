import { useEffect, useLayoutEffect, useState } from 'react';
import { Film, CheckCircle2, Tv, Plus, X } from 'lucide-react';
import DramaCard from '../components/DramaCard';

// Fonction de vérification du cache 24h
function getValidCachedDramas() {
  const cached = localStorage.getItem("viflix_cached_250_v2");
  if (!cached) return null;

  try {
    const { data, timestamp } = JSON.parse(cached);
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    
    // Si le cache a moins de 24h, on l'utilise !
    if (Date.now() - timestamp < ONE_DAY_MS) {
      return data;
    }
  } catch (error) {
    console.error("Détail :", error);
  }
  return null;
}

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  
  // 1. Chargement instantané depuis le cache 24h s'il est valide
  const [dramas, setDramas] = useState(() => {
    const cachedData = getValidCachedDramas();
    return cachedData ? cachedData : [];
  });

  const [isLoading, setIsLoading] = useState(() => {
    return !getValidCachedDramas();
  });

  const [activeTab, setActiveTab] = useState('all');

  const [customDramas, setCustomDramas] = useState(() => {
    const saved = localStorage.getItem("viflix_custom_dramas");
    return saved ? JSON.parse(saved) : [];
  });

  const [watchedList, setWatchedList] = useState(() => {
    const saved = localStorage.getItem("viflix_watched_v2");
    return saved ? JSON.parse(saved) : [];
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalQuery, setModalQuery] = useState("");
  const [modalResults, setModalResults] = useState([]);
  const [isModalLoading, setIsModalLoading] = useState(false);

  const apiKey = import.meta.env.VITE_TMDB_API_KEY;

  // Enregistrement de la position du scroll
  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem("viflix_scroll_pos", window.scrollY.toString());
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Restauration de la position du scroll
  useLayoutEffect(() => {
    if (!isLoading) {
      const savedPosition = sessionStorage.setItem ? sessionStorage.getItem("viflix_scroll_pos") : null;
      if (savedPosition) {
        window.scrollTo(0, parseInt(savedPosition, 10));
      }
    }
  }, [isLoading]);

  useEffect(() => {
    localStorage.setItem("viflix_watched_v2", JSON.stringify(watchedList));
  }, [watchedList]);

  useEffect(() => {
    localStorage.setItem("viflix_custom_dramas", JSON.stringify(customDramas));
  }, [customDramas]);

  useEffect(() => {
    document.title = searchQuery === "" 
      ? "VIFLIX - Check Kdramas" 
      : `Recherche : ${searchQuery}`;
  }, [searchQuery]);

  // Chargement / Récupération avec cache 24h
  useEffect(() => {
    async function fetchKdramas() {
      // Si recherche active
      if (searchQuery.trim() !== "") {
        setIsLoading(true);
        try {
          const url = `https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&language=fr-FR&query=${encodeURIComponent(searchQuery)}&page=1`;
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

      // Si le cache 24h existe déjà, AUCUNE requête TMDB n'est exécutée !
      const existingCache = getValidCachedDramas();
      if (existingCache) {
        setDramas(existingCache);
        setIsLoading(false);
        return;
      }

      // Rechargement uniquement tous les 24h
      setIsLoading(true);
      try {
        const pageNumbers = Array.from({ length: 13 }, (_, i) => i + 1);
        const requests = pageNumbers.map((page) =>
          fetch(
            `https://api.themoviedb.org/3/discover/tv?api_key=${apiKey}&language=fr-FR&with_original_language=ko&first_air_date.gte=2021-01-01&first_air_date.lte=2026-12-31&sort_by=popularity.desc&vote_count.gte=30&page=${page}`
          ).then((res) => res.json())
        );

        const pagesData = await Promise.all(requests);
        const allFetched = pagesData.flatMap((data) => data.results || []);
        const top250 = allFetched.slice(0, 250);

        // Sauvegarde dans localStorage avec timestamp
        const cachePayload = {
          timestamp: Date.now(),
          data: top250
        };
        localStorage.setItem("viflix_cached_250_v2", JSON.stringify(cachePayload));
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

  // Recherche dans la Modale
  useEffect(() => {
    if (!modalQuery.trim()) return;

    const timer = setTimeout(async () => {
      setIsModalLoading(true);
      try {
        const url = `https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&language=fr-FR&query=${encodeURIComponent(modalQuery)}`;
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

  const handleModalQueryChange = (e) => {
    const val = e.target.value;
    setModalQuery(val);
    if (!val.trim()) {
      setModalResults([]);
    }
  };

  const handleAddFromTMDB = (selectedDrama) => {
    if (!customDramas.some((item) => item.id === selectedDrama.id)) {
      setCustomDramas((prev) => [...prev, selectedDrama]);
    }
    setIsModalOpen(false);
    setModalQuery("");
    setModalResults([]);
  };

  const toggleWatched = (drama) => {
    setWatchedList((prevList) => {
      const isAlreadyWatched = prevList.some((item) => item.id === drama.id);
      return isAlreadyWatched 
        ? prevList.filter((item) => item.id !== drama.id)
        : [...prevList, drama];
    });
  };

  const allDramas = [...customDramas, ...dramas];
  const uniqueDramas = Array.from(
    new Map(allDramas.map((item) => [item.id, item])).values()
  );

  uniqueDramas.sort((a, b) => {
    const titleA = (a.name || a.title || "").toLowerCase();
    const titleB = (b.name || b.title || "").toLowerCase();
    return titleA.localeCompare(titleB, 'fr', { sensitivity: 'base' });
  });

  const filteredDramas = uniqueDramas.filter((drama) => {
    const isWatched = watchedList.some((item) => item.id === drama.id);
    if (activeTab === 'watched') return isWatched;
    if (activeTab === 'unwatched') return !isWatched;
    return true;
  });

  const groupedDramas = filteredDramas.reduce((acc, drama) => {
    const title = (drama.name || drama.title || "").trim();
    let firstChar = title.charAt(0).toUpperCase();
    firstChar = firstChar.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const letter = /^[A-Z]$/.test(firstChar) ? firstChar : "#";

    if (!acc[letter]) {
      acc[letter] = [];
    }
    acc[letter].push(drama);
    return acc;
  }, {});

  const sortedLetters = Object.keys(groupedDramas).sort((a, b) => {
    if (a === "#") return 1;
    if (b === "#") return -1;
    return a.localeCompare(b);
  });

  const totalLoaded = uniqueDramas.length;
  const totalWatched = watchedList.length;
  const totalUnwatched = Math.max(0, totalLoaded - totalWatched);

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans">
      
      {/* Header */}
      <header className="sticky top-0 z-40 bg-gray-900/90 backdrop-blur-md border-b border-gray-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-['Bebas_Neue'] tracking-widest text-[#c74545] uppercase cursor-pointer hover:opacity-90 transition">
            VIFLIX
          </h1>
          <span className="bg-[#c74545]/20 text-[#c74545] border border-[#c74545]/40 text-xs font-bold px-3 py-1 rounded-full">
            {watchedList.length} vu{watchedList.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <input
              type="text"
              placeholder="Chercher un drama..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-800/80 text-white placeholder-gray-400 px-4 py-2 rounded-full border border-gray-700 focus:outline-none focus:border-[#c74545] focus:ring-2 focus:ring-[#c74545]/30 transition-all text-sm"
            />
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[#c74545] hover:bg-[#b33a3a] text-white text-sm font-semibold px-4 py-2 rounded-full flex items-center gap-2 transition-all shadow-md shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Ajouter</span>
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        
        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div 
            onClick={() => setActiveTab('all')}
            className={`p-4 rounded-2xl flex items-center justify-between shadow-lg border cursor-pointer transition-all ${
              activeTab === 'all' ? 'bg-gray-800/90 border-[#c74545]' : 'bg-gray-900/80 border-gray-800 hover:border-gray-700'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-gray-400">Total affichés</p>
              <p className="text-2xl font-bold text-white mt-1">{totalLoaded}</p>
            </div>
            <div className="p-3 bg-gray-800 rounded-xl text-gray-300">
              <Film className="w-6 h-6" />
            </div>
          </div>

          <div 
            onClick={() => setActiveTab('watched')}
            className={`p-4 rounded-2xl flex items-center justify-between shadow-lg border cursor-pointer transition-all ${
              activeTab === 'watched' ? 'bg-emerald-950/30 border-emerald-500' : 'bg-gray-900/80 border-gray-800 hover:border-gray-700'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-gray-400">Dramas Vus</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{totalWatched}</p>
            </div>
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          <div 
            onClick={() => setActiveTab('unwatched')}
            className={`p-4 rounded-2xl flex items-center justify-between shadow-lg border cursor-pointer transition-all ${
              activeTab === 'unwatched' ? 'bg-[#c74545]/10 border-[#c74545]' : 'bg-gray-900/80 border-gray-800 hover:border-gray-700'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-gray-400">Restants à voir</p>
              <p className="text-2xl font-bold text-[#c74545] mt-1">{totalUnwatched}</p>
            </div>
            <div className="p-3 bg-[#c74545]/10 border border-[#c74545]/20 rounded-xl text-[#c74545]">
              <Tv className="w-6 h-6" />
            </div>
          </div>
        </section>

        {/* Header section */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-bold text-gray-100">
            {searchQuery !== "" ? (
              <>Résultats pour : <span className="text-[#c74545]">"{searchQuery}"</span></>
            ) : activeTab === 'watched' ? (
              "Dramas marqués comme Vus"
            ) : activeTab === 'unwatched' ? (
              "Dramas Restants à voir"
            ) : (
              "Catalogue Kdramas (Classé de A à Z)"
            )}
          </h2>

          <div className="flex items-center gap-1 bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-semibold shrink-0">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'all' ? 'bg-[#c74545] text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Tous ({totalLoaded})
            </button>
            <button
              onClick={() => setActiveTab('unwatched')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'unwatched' ? 'bg-[#c74545] text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              À voir ({totalUnwatched})
            </button>
            <button
              onClick={() => setActiveTab('watched')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'watched' ? 'bg-[#c74545] text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Vus ({totalWatched})
            </button>
          </div>
        </div>

        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <div className="w-10 h-10 border-4 border-[#c74545] border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="animate-pulse">Chargement du catalogue...</p>
          </div>
        )}

        {!isLoading && sortedLetters.length > 0 && (
          <div className="space-y-8">
            {sortedLetters.map((letter) => (
              <section key={letter} className="space-y-3">
                <div className="sticky top-18 z-30 bg-gray-950/90 backdrop-blur-md py-2 border-b border-gray-800/80 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[#c74545]/20 border border-[#c74545]/40 text-[#c74545] font-black text-sm flex items-center justify-center shadow-sm">
                    {letter}
                  </span>
                  <span className="text-xs font-semibold text-gray-400">
                    {groupedDramas[letter].length} drama{groupedDramas[letter].length > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {groupedDramas[letter].map((drama) => (
                    <DramaCard 
                      key={drama.id} 
                      movie={drama}
                      isWatched={watchedList.some((item) => item.id === drama.id)}
                      onToggleWatched={toggleWatched}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {!isLoading && sortedLetters.length === 0 && (
          <div className="mt-12 text-center py-16 bg-gray-900/30 border border-gray-800/80 rounded-2xl text-gray-400">
            <p className="text-base font-medium">
              {activeTab === 'watched' 
                ? "Tu n'as encore marqué aucun drama comme vu."
                : "Aucun drama ne correspond à tes critères."}
            </p>
          </div>
        )}

      </main>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative flex flex-col max-h-[80vh]">
            <button
              onClick={() => {
                setIsModalOpen(false);
                setModalQuery("");
                setModalResults([]);
              }}
              className="absolute top-5 right-5 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-4">Ajouter un drama via TMDB</h3>

            <input
              type="text"
              autoFocus
              value={modalQuery}
              onChange={handleModalQueryChange}
              placeholder="Tape le nom du drama..."
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#c74545] focus:ring-1 focus:ring-[#c74545] mb-4"
            />

            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              {isModalLoading && (
                <p className="text-xs text-gray-400 text-center py-6 animate-pulse">
                  Recherche sur TMDB en cours...
                </p>
              )}

              {!isModalLoading && modalQuery && modalResults.length === 0 && (
                <p className="text-xs text-gray-500 text-center py-6">
                  Aucun drama correspondant trouvé sur TMDB.
                </p>
              )}

              {!isModalLoading && modalResults.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 bg-gray-950/60 border border-gray-800 rounded-xl hover:border-gray-700 transition"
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
                        {item.first_air_date ? item.first_air_date.substring(0, 4) : 'N/A'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleAddFromTMDB(item)}
                    className="bg-[#c74545] hover:bg-[#b33a3a] text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 shrink-0 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ajouter
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
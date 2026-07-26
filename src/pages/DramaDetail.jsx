import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, Calendar, Tv, CheckCircle2, Circle } from 'lucide-react';

export default function DramaDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [drama, setDrama] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [watchedList, setWatchedList] = useState(() => {
    const saved = localStorage.getItem("viflix_watched_v2");
    return saved ? JSON.parse(saved) : [];
  });

  const apiKey = import.meta.env.VITE_TMDB_API_KEY;

  useEffect(() => {
    localStorage.setItem("viflix_watched_v2", JSON.stringify(watchedList));
  }, [watchedList]);

  useEffect(() => {
    async function fetchDramaDetail() {
      setIsLoading(true);
      try {
        const response = await fetch(
          `https://api.themoviedb.org/3/tv/${id}?api_key=${apiKey}&language=fr-FR`
        );
        const data = await response.json();
        setDrama(data);
      } catch (error) {
        console.error("Erreur de chargement du drama :", error);
      } finally {
        setIsLoading(false);
      }
    }

    if (id && apiKey) {
      fetchDramaDetail();
    }
  }, [id, apiKey]);

  const isWatched = watchedList.some((item) => item.id === Number(id));

  const toggleWatched = () => {
    if (!drama) return;
    setWatchedList((prev) => {
      const exists = prev.some((item) => item.id === drama.id);
      return exists
        ? prev.filter((item) => item.id !== drama.id)
        : [...prev, drama];
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#c74545] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="animate-pulse text-gray-400">Chargement des détails...</p>
      </div>
    );
  }

  if (!drama) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center p-6">
        <p className="text-gray-400 mb-4">Impossible de trouver ce drama.</p>
        <button
          onClick={() => navigate(-1)}
          className="bg-[#c74545] text-white px-5 py-2.5 rounded-full font-semibold flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour au catalogue
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans relative">
      
      {/* Bouton Retour */}
      <div className="fixed top-6 left-6 z-50">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 bg-gray-900/80 hover:bg-gray-800 text-white text-sm font-semibold px-4 py-2.5 rounded-full border border-gray-700/80 backdrop-blur-md shadow-2xl transition hover:scale-105 active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 text-[#c74545]" />
          <span>Retour</span>
        </button>
      </div>

      {/* Banner / Hero avec taille d'image w1280 au lieu d'original */}
      <div className="relative w-full h-[45vh] md:h-[60vh] lg:h-[68vh] min-h-95 overflow-hidden">
        {drama.backdrop_path ? (
          <img
            src={`https://image.tmdb.org/t/p/w1280${drama.backdrop_path}`}
            alt={drama.name}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gray-900" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-gray-950 via-gray-950/20 to-gray-950/60"></div>
      </div>

      {/* Informations */}
      <main className="max-w-5xl mx-auto px-6 -mt-24 sm:-mt-28 md:-mt-32 relative z-10 pb-16">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          
          {/* Poster */}
          <div className="w-48 sm:w-56 shrink-0 mx-auto md:mx-0 rounded-2xl overflow-hidden border-2 border-gray-800/80 shadow-2xl bg-gray-900/90 backdrop-blur-sm">
            {drama.poster_path ? (
              <img
                src={`https://image.tmdb.org/t/p/w500${drama.poster_path}`}
                alt={drama.name}
                className="w-full h-auto object-cover"
              />
            ) : (
              <div className="w-full h-72 flex items-center justify-center text-gray-500 text-xs">
                Aucun poster
              </div>
            )}
          </div>

          {/* Détails */}
          <div className="flex-1 space-y-5 text-center md:text-left bg-gray-950/40 md:bg-transparent backdrop-blur-sm md:backdrop-blur-none p-4 md:p-0 rounded-2xl border border-gray-800/40 md:border-none">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-wide">
                {drama.name || drama.original_name}
              </h1>
              {drama.tagline && (
                <p className="text-sm italic text-gray-400 mt-1">"{drama.tagline}"</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs font-semibold text-gray-300">
              <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-3.5 py-1.5 rounded-full">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                <span>{drama.vote_average ? drama.vote_average.toFixed(1) : 'N/A'} / 10</span>
              </div>

              <div className="flex items-center gap-1.5 bg-gray-900/80 border border-gray-800 px-3.5 py-1.5 rounded-full">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                <span>{drama.first_air_date ? drama.first_air_date.substring(0, 4) : 'N/A'}</span>
              </div>

              <div className="flex items-center gap-1.5 bg-gray-900/80 border border-gray-800 px-3.5 py-1.5 rounded-full">
                <Tv className="w-3.5 h-3.5 text-gray-400" />
                <span>{drama.number_of_episodes || '?'} épisodes ({drama.number_of_seasons || 1} saison{drama.number_of_seasons > 1 ? 's' : ''})</span>
              </div>
            </div>

            {drama.genres && drama.genres.length > 0 && (
              <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                {drama.genres.map((genre) => (
                  <span
                    key={genre.id}
                    className="bg-gray-900/90 border border-gray-800 text-gray-400 text-xs px-3 py-1 rounded-lg"
                  >
                    {genre.name}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-2">
              <button
                onClick={toggleWatched}
                className={`px-5 py-2.5 rounded-full text-sm font-semibold flex items-center gap-2 mx-auto md:mx-0 transition shadow-lg ${
                  isWatched
                    ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/30'
                    : 'bg-[#c74545] hover:bg-[#b33a3a] text-white'
                }`}
              >
                {isWatched ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Marqué comme Vu
                  </>
                ) : (
                  <>
                    <Circle className="w-4 h-4" />
                    Marquer comme Vu
                  </>
                )}
              </button>
            </div>

            <div className="pt-4 border-t border-gray-800/80 text-left">
              <h3 className="text-sm font-bold text-gray-200 mb-2 uppercase tracking-wider">
                Synopsis
              </h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                {drama.overview || "Aucun synopsis disponible en français."}
              </p>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
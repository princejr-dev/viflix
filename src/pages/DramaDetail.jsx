import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Star,
  Calendar,
  Tv,
  Heart,
  Plus,
  Minus,
  Trash2,
  Save,
  Clapperboard,
  Bookmark,
} from "lucide-react";
import { useLibrary, STATUS_CONFIG } from "../context/contexts";

function PersonalTrackingForm({ initialRating, initialNotes, onSave }) {
  const [notesInput, setNotesInput] = useState(initialNotes);
  const [ratingInput, setRatingInput] = useState(initialRating);
  const [notesSavedToast, setNotesSavedToast] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    const parsedRating =
      ratingInput === ""
        ? null
        : Math.max(0, Math.min(10, parseFloat(ratingInput)));

    onSave(Number.isNaN(parsedRating) ? null : parsedRating, notesInput.trim());
    setNotesSavedToast(true);
    setTimeout(() => setNotesSavedToast(false), 2000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-2">
          Ma note personnelle
        </label>

        <div className="relative max-w-36">
          <input
            type="number"
            step="0.5"
            min="0"
            max="10"
            placeholder="Ex : 8.5"
            value={ratingInput}
            onChange={(e) => setRatingInput(e.target.value)}
            className="w-full bg-[#0b0b10] border border-white/10 rounded-xl px-4 py-3 pr-12 text-white text-sm outline-none focus:border-[#c74545] transition"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-500">
            /10
          </span>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-400 mb-2">
          Commentaire / Avis personnel
        </label>

        <textarea
          rows="4"
          placeholder="Tes impressions, épisode préféré, OST..."
          value={notesInput}
          onChange={(e) => setNotesInput(e.target.value)}
          className="w-full resize-y bg-[#0b0b10] border border-white/10 rounded-xl p-4 text-sm text-white placeholder-gray-600 outline-none focus:border-[#c74545] transition"
        />
      </div>

      <div className="flex items-center flex-wrap gap-3">
        <button
          type="submit"
          className="flex items-center justify-center gap-2 bg-[#c74545] hover:bg-[#b33a3a] text-white text-xs font-semibold px-5 py-3 rounded-xl transition"
        >
          <Save className="w-4 h-4" />
          Enregistrer
        </button>

        {notesSavedToast && (
          <span className="text-xs text-emerald-400 font-medium">
            Enregistré !
          </span>
        )}
      </div>
    </form>
  );
}

export default function DramaDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getDramaEntry, upsertDrama, removeDrama } = useLibrary();

  const [drama, setDrama] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const entry = getDramaEntry(id);
  const currentEpisode = entry?.currentEpisode ?? 0;
  const [episodeDraft, setEpisodeDraft] = useState(null);
  const apiKey = import.meta.env.VITE_TMDB_API_KEY;
  const [isHistoricalImport, setIsHistoricalImport] = useState(false);

  // Chargement des détails depuis TMDB
  useEffect(() => {
    let isMounted = true;

    async function fetchDramaDetail() {
      setIsLoading(true);

      try {
        const response = await fetch(
          `https://api.themoviedb.org/3/tv/${id}?api_key=${apiKey}&language=fr-FR`,
        );

        const data = await response.json();

        if (isMounted) {
          setDrama(data);
        }
      } catch (error) {
        console.error("Erreur de chargement du drama :", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    if (id && apiKey) {
      fetchDramaDetail();
    }

    return () => {
      isMounted = false;
    };
  }, [id, apiKey]);

  // Complétion silencieuse du nombre total d'épisodes
  const entryId = entry?.tmdbId;
  const entryTotalEpisodes = entry?.totalEpisodes;
  const dramaTotalEpisodes = drama?.number_of_episodes;

  useEffect(() => {
    if (drama && entryId && !entryTotalEpisodes && dramaTotalEpisodes) {
      upsertDrama(drama, { totalEpisodes: dramaTotalEpisodes });
    }
  }, [drama, entryId, entryTotalEpisodes, dramaTotalEpisodes, upsertDrama]);

  useEffect(() => {
    const dramaTitle = drama?.name || drama?.title;

    document.title = dramaTitle
      ? `${dramaTitle} - VIFLIX`
      : "Détail du drama - VIFLIX";
  }, [drama]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#09090d] text-white flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-[3px] border-[#c74545] border-t-transparent rounded-full animate-spin mb-5" />
        <p className="text-sm text-gray-500 animate-pulse">
          Chargement des détails...
        </p>
      </div>
    );
  }

  if (!drama || drama.success === false) {
    return (
      <div className="min-h-screen bg-[#09090d] text-white flex flex-col items-center justify-center p-6">
        <Clapperboard className="w-10 h-10 text-gray-700 mb-5" />
        <p className="text-gray-400 mb-5 text-sm">
          Impossible de trouver ce drama.
        </p>

        <button
          onClick={() => navigate(-1)}
          className="bg-[#c74545] hover:bg-[#b33a3a] text-white px-5 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour au catalogue
        </button>
      </div>
    );
  }

  const maxEpisodes = drama.number_of_episodes || entry?.totalEpisodes || 999;

  const handleStatusChange = (newStatus) => {
    upsertDrama(
      drama,
      {
        status: newStatus,
        totalEpisodes: drama.number_of_episodes || null,
      },
      { skipActivityLog: isHistoricalImport },
    );
  };

  const handleEpisodeChange = (nextEp) => {
    const clamped = Math.max(0, Math.min(maxEpisodes, Number(nextEp) || 0));
    const currentStatus = entry?.status || "watching";

    upsertDrama(
      drama,
      {
        status:
          currentStatus === "plan_to_watch" && clamped > 0
            ? "watching"
            : currentStatus,
        currentEpisode: clamped,
        totalEpisodes: drama.number_of_episodes || null,
      },
      { skipActivityLog: isHistoricalImport },
    );
  };

  const handleToggleFavorite = () => {
    upsertDrama(drama, {
      status: entry?.status || "plan_to_watch",
      isFavorite: !entry?.isFavorite,
      totalEpisodes: drama.number_of_episodes || null,
    });
  };

  const handleSavePersonalTracking = (rating, notes) => {
    upsertDrama(
      drama,
      {
        status: entry?.status || "plan_to_watch",
        rating,
        notes,
        totalEpisodes: drama.number_of_episodes || null,
      },
      { skipActivityLog: isHistoricalImport },
    );
  };

  const initialRatingStr =
    entry?.rating !== null && entry?.rating !== undefined
      ? String(entry.rating)
      : "";

  const initialNotesStr = entry?.notes || "";

  const progress =
    drama.number_of_episodes > 0
      ? Math.min(100, (currentEpisode / drama.number_of_episodes) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#09090d] text-white font-sans relative overflow-x-hidden">
      {/* Bannière cinématographique */}
      <div className="absolute top-0 left-0 w-full h-135 md:h-155 overflow-hidden pointer-events-none">
        {drama.backdrop_path ? (
          <img
            src={`https://image.tmdb.org/t/p/w1280${drama.backdrop_path}`}
            alt={drama.name}
            className="w-full h-full object-cover object-center opacity-45"
          />
        ) : (
          <div className="w-full h-full bg-[#111116]" />
        )}

        <div className="absolute inset-0 bg-linear-to-b from-[#09090d]/40 via-[#09090d]/50 to-[#09090d]" />
        <div className="absolute inset-0 bg-linear-to-r from-[#09090d]/80 via-transparent to-[#09090d]/60" />
      </div>

      {/* Navigation */}
      <header className="relative z-20 max-w-7xl mx-auto px-5 sm:px-8 pt-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2.5 bg-black/30 hover:bg-black/60 border border-white/10 backdrop-blur-xl text-gray-200 hover:text-white text-sm font-medium px-4 py-2.5 rounded-xl transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </button>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-12 md:pt-20 pb-20">
        {/* Présentation du drama */}
        <section className="grid grid-cols-1 md:grid-cols-[240px_1fr] lg:grid-cols-[280px_1fr] gap-8 lg:gap-12 items-start">
          {/* Poster */}
          <div className="w-52 sm:w-60 md:w-full mx-auto md:mx-0">
            <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-black/50 bg-[#15151c]">
              {drama.poster_path ? (
                <img
                  src={`https://image.tmdb.org/t/p/w500${drama.poster_path}`}
                  alt={drama.name}
                  className="w-full h-auto object-cover"
                />
              ) : (
                <div className="aspect-2/3 flex items-center justify-center text-gray-600 text-sm">
                  Aucun poster
                </div>
              )}

              <div className="absolute inset-0 ring-1 ring-inset ring-white/5 rounded-2xl pointer-events-none" />
            </div>

            <button
              onClick={handleToggleFavorite}
              className={`w-full mt-4 flex items-center justify-center gap-2.5 py-3 rounded-xl border text-sm font-semibold transition ${
                entry?.isFavorite
                  ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                  : "bg-white/4 border-white/10 text-gray-300 hover:bg-white/8 hover:border-white/20"
              }`}
            >
              <Heart
                className={`w-4 h-4 ${
                  entry?.isFavorite ? "fill-rose-500 text-rose-500" : ""
                }`}
              />
              {entry?.isFavorite ? "Dans mes favoris" : "Ajouter aux favoris"}
            </button>
          </div>

          {/* Informations principales */}
          <div className="flex flex-col text-center md:text-left pt-2 md:pt-6">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-4">
              <span className="text-[10px] font-bold tracking-[0.25em] uppercase text-[#d65353]">
                Viflix Collection
              </span>
              <span className="w-8 h-px bg-[#c74545]/60" />
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-white">
              {drama.name || drama.original_name}
            </h1>

            {drama.original_name && drama.original_name !== drama.name && (
              <p className="text-sm text-gray-500 mt-2">
                {drama.original_name}
              </p>
            )}

            {drama.tagline && (
              <p className="text-gray-400 italic text-sm sm:text-base mt-4">
                « {drama.tagline} »
              </p>
            )}

            {/* Métadonnées */}
            <div className="flex flex-wrap justify-center md:justify-start items-center gap-2.5 mt-7">
              <div className="flex items-center gap-2 bg-amber-400/10 border border-amber-400/20 text-amber-400 px-3.5 py-2 rounded-lg text-xs font-semibold">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                TMDB{" "}
                {drama.vote_average ? drama.vote_average.toFixed(1) : "N/A"} /
                10
              </div>

              <div className="flex items-center gap-2 bg-white/4 border border-white/10 text-gray-300 px-3.5 py-2 rounded-lg text-xs">
                <Calendar className="w-3.5 h-3.5 text-gray-500" />
                {drama.first_air_date
                  ? drama.first_air_date.substring(0, 4)
                  : "N/A"}
              </div>

              <div className="flex items-center gap-2 bg-white/4 border border-white/10 text-gray-300 px-3.5 py-2 rounded-lg text-xs">
                <Tv className="w-3.5 h-3.5 text-gray-500" />
                {drama.number_of_episodes || "?"} épisodes
              </div>

              <div className="flex items-center gap-2 bg-white/4 border border-white/10 text-gray-300 px-3.5 py-2 rounded-lg text-xs">
                <Clapperboard className="w-3.5 h-3.5 text-gray-500" />
                {drama.number_of_seasons || 1} saison
                {drama.number_of_seasons > 1 ? "s" : ""}
              </div>
            </div>

            {/* Genres */}
            {drama.genres && drama.genres.length > 0 && (
              <div className="flex flex-wrap justify-center md:justify-start gap-2 mt-6">
                {drama.genres.map((genre) => (
                  <span
                    key={genre.id}
                    className="bg-white/4 border border-white/10 text-gray-400 text-xs px-3.5 py-2 rounded-lg"
                  >
                    {genre.name}
                  </span>
                ))}
              </div>
            )}

            {/* Synopsis */}
            <div className="mt-9 max-w-3xl text-left">
              <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-gray-300 mb-3">
                Synopsis
              </h2>

              <p className="text-gray-400 text-sm leading-7">
                {drama.overview || "Aucun synopsis disponible en français."}
              </p>
            </div>
          </div>
        </section>

        {/* Séparateur */}
        <div className="h-px bg-linear-to-r from-transparent via-white/10 to-transparent my-12 md:my-16" />

        {/* Espace de suivi personnel */}
        <section className="max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Bookmark className="w-4 h-4 text-[#d65353]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d65353]">
                  Ma bibliothèque
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Mon suivi personnel
              </h2>

              <p className="text-gray-500 text-sm mt-2">
                Garde une trace de ton expérience avec ce drama.
              </p>
            </div>

            {entry && (
              <button
                onClick={() => removeDrama(id)}
                className="inline-flex items-center gap-2 text-xs text-gray-500 hover:text-rose-400 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Retirer de ma bibliothèque
              </button>
            )}
          </div>

          <div className="bg-[#111116]/90 border border-white/8 rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-2xl shadow-black/20 space-y-8">
            {/* Statut */}
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-4">
                Statut de visionnage
              </label>

              <div className="flex flex-wrap gap-2">
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                  const isActive = entry?.status === key;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleStatusChange(key)}
                      className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition ${
                        isActive
                          ? `${cfg.color} ring-1 ring-[#c74545]/40`
                          : "bg-[#0b0b10] border-white/8 text-gray-500 hover:text-white hover:border-white/20"
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>

              <label className="mt-3 flex items-start gap-2.5 rounded-xl border border-white/8 bg-[#0b0b10] px-3.5 py-2.5 cursor-pointer hover:border-white/15 transition">
                <input
                  type="checkbox"
                  checked={isHistoricalImport}
                  onChange={(e) => setIsHistoricalImport(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-white/20 bg-transparent accent-[#c74545] cursor-pointer"
                />
                <div className="space-y-0.5">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-gray-200">
                    Déjà vu par le passé ?
                  </span>
                  <p className="text-[11px] text-gray-500 leading-snug">
                    Coche cette case si tu as déjà regardé ce drama avant de
                    l'ajouter à ta bibliothèque.
                  </p>
                </div>
              </label>
            </div>

            <div className="h-px bg-white/7" />

            {/* Progression */}
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <label className="text-xs font-semibold text-gray-300">
                  Progression des épisodes
                </label>

                <span className="text-xs text-gray-500">
                  {drama.number_of_episodes
                    ? `${Math.round(progress)} % terminé`
                    : "Progression"}
                </span>
              </div>

              <div className="flex items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => handleEpisodeChange(currentEpisode - 1)}
                  className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-[#0b0b10] border border-white/10 text-gray-400 hover:text-white hover:border-white/30 transition"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-center gap-2 bg-[#0b0b10] border border-white/10 rounded-xl px-3 py-2.5">
                    <input
                      type="number"
                      min="0"
                      max={maxEpisodes}
                      value={episodeDraft ?? String(currentEpisode)}
                      onChange={(e) => setEpisodeDraft(e.target.value)}
                      onBlur={() => {
                        if (episodeDraft !== null) {
                          handleEpisodeChange(episodeDraft);
                          setEpisodeDraft(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.currentTarget.blur();
                        }
                      }}
                      className="w-16 bg-transparent text-center font-bold text-white text-lg focus:outline-none"
                    />

                    <span className="text-gray-600 text-sm">
                      / {drama.number_of_episodes || "?"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleEpisodeChange(currentEpisode + 1)}
                  className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-[#c74545] hover:bg-[#b33a3a] text-white transition"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {drama.number_of_episodes > 0 && (
                <div className="mt-4">
                  <div className="h-1.5 w-full bg-[#08080c] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#c74545] rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="h-px bg-white/[0.07]" />

            {/* Note et commentaire */}
            <div>
              <div className="mb-5">
                <h3 className="text-xs font-semibold text-gray-300">
                  Mon appréciation
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Note et commentaire personnels.
                </p>
              </div>

              <PersonalTrackingForm
                key={`${id}-${initialRatingStr}-${initialNotesStr}`}
                initialRating={initialRatingStr}
                initialNotes={initialNotesStr}
                onSave={handleSavePersonalTracking}
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

import { useMemo, useState } from "react";
import {
  BookmarkPlus,
  Check,
  ChevronUp,
  EyeOff,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  DURATION_OPTIONS,
  GENRE_OPTIONS,
  MOOD_OPTIONS,
  pickRecommendations,
} from "../utils/recommendationEngine";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w342";

export default function QuickPickSection({
  catalog = [],
  libraryMap = {},
  onAddToPlanToWatch,
  onOpenDrama,
}) {
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [selectedMood, setSelectedMood] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState("any");
  const [ignoredIds, setIgnoredIds] = useState(() => new Set());
  const [addedIds, setAddedIds] = useState(() => new Set());
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);

  const toggleGenre = (genreId) => {
    setSelectedGenres((prev) => {
      if (prev.includes(genreId)) {
        return prev.filter((id) => id !== genreId);
      }
      if (prev.length >= 2) {
        return [prev[1], genreId];
      }
      return [...prev, genreId];
    });
  };

  const generateSelection = (nextIgnored = ignoredIds) => {
    const picks = pickRecommendations({
      catalog,
      libraryMap,
      ignoredIds: nextIgnored,
      selectedGenres,
      selectedMood,
      selectedDuration,
      limit: 3,
    });
    setResults(picks);
    setHasSearched(true);
  };

  const handleIgnoreForSession = (dramaId) => {
    const nextIgnored = new Set(ignoredIds);
    nextIgnored.add(dramaId);
    setIgnoredIds(nextIgnored);

    // Remplace uniquement le titre masqué tout en gardant les autres cartes visibles
    const kept = results.filter((item) => item.id !== dramaId);
    const exclusionSet = new Set([
      ...nextIgnored,
      ...kept.map((item) => item.id),
    ]);

    const replacement = pickRecommendations({
      catalog,
      libraryMap,
      ignoredIds: exclusionSet,
      selectedGenres,
      selectedMood,
      selectedDuration,
      limit: 1,
    });

    setResults([...kept, ...replacement]);
  };

  const handleAddToWatchlist = async (item) => {
    if (!onAddToPlanToWatch) return;
    await onAddToPlanToWatch(item.drama);
    setAddedIds((prev) => new Set(prev).add(item.id));
  };

  const hasFilters = useMemo(
    () =>
      selectedGenres.length > 0 ||
      selectedMood !== null ||
      selectedDuration !== "any",
    [selectedGenres, selectedMood, selectedDuration],
  );

  return (
    <section className="mb-8 rounded-3xl border border-white/10 bg-[#101015] p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
      {/* En-tête compact */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#d95b5b]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Découverte rapide</span>
          </div>
          <h2 className="mt-1.5 text-lg font-bold tracking-tight text-white sm:text-xl">
            Que regarder aujourd’hui ?
          </h2>
          <p className="mt-1 text-xs text-gray-400">
            Choisis jusqu’à 2 genres, une ambiance ou une durée. Ta bibliothèque
            est exclue automatiquement.
          </p>
        </div>

        {hasSearched && (
          <button
            type="button"
            onClick={() => setHasSearched(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/4 px-3 py-1.5 text-xs font-medium text-gray-300 transition hover:bg-white/8 hover:text-white cursor-pointer"
          >
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Replier</span>
          </button>
        )}
      </div>

      {/* Sélecteurs compacts */}
      <div className="mt-5 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            Genres (max 2)
          </span>
          {GENRE_OPTIONS.map((genre) => {
            const active = selectedGenres.includes(genre.id);
            return (
              <button
                key={genre.id}
                type="button"
                onClick={() => toggleGenre(genre.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "bg-[#c74545] text-white shadow-sm shadow-[#c74545]/25"
                    : "border border-white/8 bg-[#09090d] text-gray-300 hover:border-white/20 hover:text-white"
                }`}
              >
                {genre.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              Ambiance
            </span>
            {MOOD_OPTIONS.map((mood) => {
              const active = selectedMood === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => setSelectedMood(active ? null : mood.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "border border-white/25 bg-white/12 text-white"
                      : "border border-white/8 bg-[#09090d] text-gray-400 hover:border-white/18 hover:text-gray-200"
                  }`}
                >
                  {mood.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              Durée
            </span>
            {DURATION_OPTIONS.map((duration) => {
              const active = selectedDuration === duration.id;
              return (
                <button
                  key={duration.id}
                  type="button"
                  onClick={() => setSelectedDuration(duration.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "border border-white/25 bg-white/12 text-white"
                      : "border border-white/8 bg-[#09090d] text-gray-400 hover:border-white/18 hover:text-gray-200"
                  }`}
                >
                  {duration.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Barre d'action */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => generateSelection()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#c74545] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#c74545]/15 transition hover:bg-[#b33a3a] active:scale-[0.99] cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>
            {hasSearched ? "Autre sélection" : "Trouver mon prochain drama"}
          </span>
        </button>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSelectedGenres([]);
              setSelectedMood(null);
              setSelectedDuration("any");
            }}
            className="text-xs font-medium text-gray-400 transition hover:text-white cursor-pointer"
          >
            Réinitialiser les filtres
          </button>
        )}

        {ignoredIds.size > 0 && (
          <span className="text-[11px] text-gray-500">
            {ignoredIds.size} titre{ignoredIds.size > 1 ? "s" : ""} masqué
            {ignoredIds.size > 1 ? "s" : ""} pour cette session
          </span>
        )}
      </div>

      {/* 3 recommandations maximum */}
      {hasSearched && (
        <div className="mt-6 border-t border-white/8 pt-5">
          {results.length === 0 ? (
            <div className="rounded-2xl border border-white/8 bg-[#09090d] px-4 py-6 text-center">
              <p className="text-sm font-medium text-gray-300">
                Aucun autre drama ne correspond à ces critères pour le moment.
              </p>
              <button
                type="button"
                onClick={() => {
                  const emptyIgnored = new Set();
                  setIgnoredIds(emptyIgnored);
                  generateSelection(emptyIgnored);
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/8 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Réafficher les titres masqués</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {results.map((item) => {
                const title =
                  item.drama.name || item.drama.title || "Drama sans titre";
                const posterUrl = item.drama.poster_path
                  ? `${TMDB_IMAGE_BASE}${item.drama.poster_path}`
                  : null;
                const isAdded =
                  addedIds.has(item.id) || Boolean(libraryMap?.[item.id]);

                return (
                  <article
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#09090d] transition hover:border-white/16"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenDrama?.(item.id)}
                      className="flex gap-3.5 p-3.5 text-left cursor-pointer"
                    >
                      <div className="h-24 w-16 shrink-0 overflow-hidden rounded-xl bg-white/5">
                        {posterUrl ? (
                          <img
                            src={posterUrl}
                            alt={title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-500">
                            Affiche
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-white">
                          {title}
                        </h3>
                        <p className="mt-1 text-[11px] text-gray-400">
                          {[
                            item.year,
                            item.episodes ? `${item.episodes} ép.` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {item.genres.length > 0 && (
                          <p className="mt-1 truncate text-[11px] text-gray-500">
                            {item.genres.join(", ")}
                          </p>
                        )}
                        <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[#e07b7b]">
                          {item.reason}
                        </p>
                      </div>
                    </button>

                    <div className="mt-auto grid grid-cols-2 gap-2 border-t border-white/6 p-3">
                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() => handleAddToWatchlist(item)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                          isAdded
                            ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 cursor-default"
                            : "bg-[#c74545] text-white hover:bg-[#b33a3a]"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Ajouté</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            <span>À voir</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleIgnoreForSession(item.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/3 px-2.5 py-2 text-xs font-medium text-gray-300 transition hover:bg-white/8 hover:text-white cursor-pointer"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Déjà vu</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

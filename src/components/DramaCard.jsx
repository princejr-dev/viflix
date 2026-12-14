import { Link } from "react-router-dom";
import { Star, Plus, Heart } from "lucide-react";
import { STATUS_CONFIG } from "../context/contexts";

export default function DramaCard({ movie, libraryEntry, onQuickAdd }) {
  const statusInfo = libraryEntry ? STATUS_CONFIG[libraryEntry.status] : null;
  const dramaId = movie.id || movie.tmdbId;
  const title = movie.name || movie.title || "Sans titre";

  const currentEp = libraryEntry?.currentEpisode || 0;
  const totalEp =
    libraryEntry?.totalEpisodes || movie.number_of_episodes || null;
  const progressPercent =
    totalEp && currentEp > 0
      ? Math.min(100, Math.round((currentEp / totalEp) * 100))
      : 0;

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111116] transition-all duration-300 hover:-translate-y-1 hover:border-white/[0.15] hover:shadow-[0_12px_35px_rgba(0,0,0,0.35)]">
      {/* Poster */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#17171d]">
        <Link to={`/drama/${dramaId}`} className="block h-full w-full">
          {movie.poster_path ? (
            <img
              src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs text-gray-500">
              Affiche indisponible
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#09090d] via-transparent to-black/20 opacity-90 transition-opacity duration-300 group-hover:opacity-100" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
        </Link>

        {/* Favori */}
        {libraryEntry?.isFavorite && (
          <div className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/65 shadow-lg backdrop-blur-md">
            <Heart className="h-3.5 w-3.5 fill-[#c74545] text-[#c74545]" />
          </div>
        )}

        {/* Statut ou ajout rapide */}
        <div className="absolute right-3 top-3 z-10">
          {statusInfo ? (
            <Link
              to={`/drama/${dramaId}`}
              className={`block rounded-lg border px-2.5 py-1.5 text-[10px] font-bold shadow-lg backdrop-blur-md ${statusInfo.color}`}
            >
              {statusInfo.label}
            </Link>
          ) : (
            <button
              onClick={(e) => {
                e.preventDefault();
                onQuickAdd(movie);
              }}
              title="Ajouter à ma bibliothèque"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-black/65 text-white shadow-lg backdrop-blur-md transition-all duration-200 hover:border-[#c74545] hover:bg-[#c74545]"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Note TMDB et progression */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-black/65 px-2.5 py-1.5 text-[11px] font-semibold text-amber-400 backdrop-blur-md">
            <Star className="h-3 w-3 fill-amber-400" />
            {movie.vote_average ? Number(movie.vote_average).toFixed(1) : "N/A"}
          </span>

          {libraryEntry && (
            <span className="rounded-lg border border-white/[0.08] bg-black/65 px-2.5 py-1.5 text-[10px] font-medium text-gray-200 backdrop-blur-md">
              Ep. {currentEp}
              {totalEp ? `/${totalEp}` : ""}
            </span>
          )}
        </div>

        {/* Progression */}
        {libraryEntry && progressPercent > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/10">
            <div
              className="h-full bg-[#c74545] shadow-[0_0_10px_rgba(199,69,69,0.5)] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </div>

      {/* Informations */}
      <Link
        to={`/drama/${dramaId}`}
        className="flex flex-1 flex-col justify-between p-3.5"
      >
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-gray-100 transition-colors duration-200 group-hover:text-[#e16b6b]">
          {title}
        </h3>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[11px] text-gray-500">
          <span>
            {movie.first_air_date
              ? movie.first_air_date.substring(0, 4)
              : "N/A"}
          </span>

          {libraryEntry?.rating !== null &&
            libraryEntry?.rating !== undefined && (
              <span className="font-semibold text-gray-300">
                {libraryEntry.rating}/10
              </span>
            )}
        </div>
      </Link>
    </div>
  );
}

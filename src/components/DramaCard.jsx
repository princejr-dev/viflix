import { Link } from 'react-router-dom';
import { Star, CheckCircle2, Circle } from 'lucide-react';

export default function DramaCard({ movie, isWatched, onToggleWatched }) {
  return (
    <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-4 flex items-center justify-between gap-4 hover:border-gray-700 transition shadow-lg">
      <Link to={`/drama/${movie.id}`} className="flex items-center gap-4 min-w-0 flex-1">
        {movie.poster_path ? (
          <img
            src={`https://image.tmdb.org/t/p/w185${movie.poster_path}`}
            alt={movie.name || movie.title}
            loading="lazy"
            className="w-16 h-24 object-cover rounded-xl shrink-0 shadow-md"
          />
        ) : (
          <div className="w-16 h-24 bg-gray-800 rounded-xl flex items-center justify-center shrink-0 text-xs text-gray-500">
            N/A
          </div>
        )}
        <div className="min-w-0">
          <h3 className="text-base font-bold text-white truncate hover:text-[#c74545] transition">
            {movie.name || movie.title}
          </h3>
          <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400">
            <span className="flex items-center gap-1 text-amber-400 font-semibold">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              {movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}
            </span>
            <span>•</span>
            <span>{movie.first_air_date ? movie.first_air_date.substring(0, 4) : 'N/A'}</span>
          </div>
        </div>
      </Link>

      <button
        onClick={() => onToggleWatched(movie)}
        className={`p-2.5 rounded-xl border transition shrink-0 ${
          isWatched
            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
            : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white'
        }`}
      >
        {isWatched ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
      </button>
    </div>
  );
}
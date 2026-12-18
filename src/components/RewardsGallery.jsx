import { useMemo } from "react";
import {
  Trophy,
  Flame,
  Tv,
  Film,
  Star,
  CalendarDays,
  CheckCircle2,
  Lock,
  Sparkles,
} from "lucide-react";
import {
  computeProgressStats,
  evaluateObjectives,
} from "../utils/progressEngine";

const CATEGORY_ICONS = {
  Épisodes: Tv,
  Bibliothèque: Film,
  Régularité: Flame,
  Critique: Star,
  Rythme: CalendarDays,
  Finitions: Sparkles,
};

function formatMonthLabel(monthKey) {
  if (!monthKey) return "";
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });
}

function ObjectiveCard({ objective, onShare }) {
  const Icon = CATEGORY_ICONS[objective.category] || Trophy;
  const isUnlocked = objective.unlocked;

  return (
    <div
      className={`relative flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:p-5 transition-all duration-200 ${
        isUnlocked
          ? "bg-[#141114] border-[#c74545]/45 shadow-lg shadow-[#c74545]/10"
          : "bg-[#111116]/90 border-white/8"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
            isUnlocked
              ? "bg-[#c74545]/15 border-[#c74545]/40 text-[#e06363]"
              : "bg-white/4 border-white/8 text-gray-500"
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
            isUnlocked
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
              : "bg-white/5 text-gray-500 border border-white/8"
          }`}
        >
          {isUnlocked ? (
            <>
              <CheckCircle2 className="h-3 w-3" />
              Débloqué
            </>
          ) : (
            <>
              <Lock className="h-3 w-3" />
              En cours
            </>
          )}
        </span>
      </div>

      <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">
          {objective.category}
        </p>
        <h3 className="text-sm sm:text-base font-bold text-white">
          {objective.title}
        </h3>
        <p className="text-xs text-gray-400 leading-relaxed">
          {objective.description}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className={isUnlocked ? "text-[#e06363]" : "text-gray-300"}>
            {Math.min(objective.current, objective.target)} / {objective.target}
          </span>
          <span className="text-gray-500">{objective.progress}%</span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-white/6">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isUnlocked ? "bg-[#c74545]" : "bg-[#c74545]/60"
            }`}
            style={{ width: `${objective.progress}%` }}
          />
        </div>

        {isUnlocked && onShare && (
          <button
            type="button"
            onClick={() => onShare(objective)}
            className="mt-2 w-full rounded-xl border border-[#c74545]/35 bg-[#c74545]/10 px-3 py-2 text-xs font-semibold text-[#e06363] transition hover:bg-[#c74545]/20 cursor-pointer"
          >
            Partager la carte
          </button>
        )}
      </div>
    </div>
  );
}

export default function RewardsGallery({
  activityDaysMap = {},
  libraryList = [],
  onSelectReward = null,
}) {
  const { stats, cumulative, monthly } = useMemo(() => {
    const computedStats = computeProgressStats(activityDaysMap, libraryList);
    const evaluated = evaluateObjectives(computedStats);
    return {
      stats: computedStats,
      ...evaluated,
    };
  }, [activityDaysMap, libraryList]);

  const unlockedCount = [...cumulative, ...monthly].filter(
    (obj) => obj.unlocked,
  ).length;
  const totalCount = cumulative.length + monthly.length;

  return (
    <section className="space-y-6">
      {/* En-tête de la galerie */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111116]/90 border border-white/8 rounded-2xl sm:rounded-3xl p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Trophy className="w-4 h-4 text-[#d65353]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d65353]">
              Mes récompenses
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Objectifs & badges
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Les objectifs cumulables incluent tes anciens dramas. Les mensuels
            se basent uniquement sur ton activité datée.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-[#0b0b10] border border-white/8 rounded-xl px-4 py-2.5 text-center">
            <p className="text-[10px] uppercase tracking-wider text-gray-500">
              Série actuelle
            </p>
            <p className="text-lg font-bold text-white flex items-center justify-center gap-1 mt-0.5">
              <Flame className="w-4 h-4 text-[#d65353]" />
              {stats.currentStreak} j
            </p>
          </div>
          <div className="bg-[#0b0b10] border border-white/8 rounded-xl px-4 py-2.5 text-center">
            <p className="text-[10px] uppercase tracking-wider text-gray-500">
              Débloqués
            </p>
            <p className="text-lg font-bold text-white mt-0.5">
              {unlockedCount} / {totalCount}
            </p>
          </div>
        </div>
      </div>

      {/* Objectifs mensuels */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#d65353]" />
            Défis de{" "}
            <span className="capitalize">
              {formatMonthLabel(stats.currentMonthKey)}
            </span>
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {monthly.map((objective) => (
            <ObjectiveCard
              key={objective.id}
              objective={objective}
              onShare={onSelectReward}
            />
          ))}
        </div>
      </div>

      {/* Objectifs cumulables */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#d65353]" />
          Objectifs cumulables
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {cumulative.map((objective) => (
            <ObjectiveCard
              key={objective.id}
              objective={objective}
              onShare={onSelectReward}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

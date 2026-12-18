import { useMemo, useState } from "react";
import { Calendar, Flame, Tv, X, Clock } from "lucide-react";
import { computeProgressStats } from "../utils/progressEngine";

const MONTH_LABELS = [
  "Jan",
  "Fév",
  "Mar",
  "Avr",
  "Mai",
  "Juin",
  "Juil",
  "Août",
  "Sep",
  "Oct",
  "Nov",
  "Déc",
];

// Formate une Date en clé locale YYYY-MM-DD (aligné avec LibraryContext)
function toLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatReadableDate(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Détermine le niveau d'intensité (0 à 4) selon le nombre d'épisodes
function getIntensityLevel(count) {
  if (!count || count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

const LEVEL_CLASSES = {
  0: "bg-[#15151d] border-white/5 hover:border-white/25",
  1: "bg-[#c74545]/25 border-[#c74545]/30 hover:border-[#c74545]/70",
  2: "bg-[#c74545]/50 border-[#c74545]/50 hover:border-[#c74545]/85",
  3: "bg-[#c74545]/75 border-[#c74545]/75 hover:border-white/60",
  4: "bg-[#c74545] border-[#e06363] hover:border-white",
};

export default function ActivityCalendar({
  activityDaysMap = {},
  libraryList = [],
}) {
  const [selectedDateKey, setSelectedDateKey] = useState(null);

  const { totalActiveDays, totalLoggedEpisodes, bestStreak } = useMemo(
    () => computeProgressStats(activityDaysMap, libraryList),
    [activityDaysMap, libraryList],
  );

  const { weeks, monthPositions } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = toLocalDateKey(today);

    // On part 52 semaines avant le lundi de la semaine en cours (53 colonnes)
    const dayOfWeek = today.getDay(); // 0 = dim, 1 = lun...
    const mondayOffset = (dayOfWeek + 6) % 7;
    const endMonday = new Date(today);
    endMonday.setDate(today.getDate() - mondayOffset);

    const startDate = new Date(endMonday);
    startDate.setDate(endMonday.getDate() - 52 * 7);

    const generatedWeeks = [];
    const generatedMonths = [];
    let lastMonth = -1;

    const cursor = new Date(startDate);
    for (let w = 0; w < 53; w += 1) {
      const week = [];
      for (let d = 0; d < 7; d += 1) {
        const dateKey = toLocalDateKey(cursor);
        const isFuture = cursor > today;
        const entry = activityDaysMap[dateKey] || null;
        const count = entry?.episodesCount || 0;

        if (d === 0) {
          const month = cursor.getMonth();
          if (month !== lastMonth) {
            generatedMonths.push({
              weekIndex: w,
              label: MONTH_LABELS[month],
            });
            lastMonth = month;
          }
        }

        week.push({
          dateKey,
          isFuture,
          isToday: dateKey === todayKey,
          count,
          level: isFuture ? -1 : getIntensityLevel(count),
          dramas: entry?.dramas || {},
        });

        cursor.setDate(cursor.getDate() + 1);
      }
      generatedWeeks.push(week);
    }

    return {
      weeks: generatedWeeks,
      monthPositions: generatedMonths,
    };
  }, [activityDaysMap]);

  const selectedDay = selectedDateKey ? activityDaysMap[selectedDateKey] : null;
  const selectedDramas = selectedDay?.dramas
    ? Object.entries(selectedDay.dramas)
    : [];

  return (
    <section className="bg-[#111116]/90 border border-white/8 rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-2xl shadow-black/20">
      {/* En-tête & statistiques */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Calendar className="w-4 h-4 text-[#d65353]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d65353]">
              Activité annuelle
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Mon rythme de visionnage
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Les 12 derniers mois. Clique sur une case pour voir le détail du
            jour.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="bg-[#0b0b10] border border-white/8 rounded-xl px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-gray-500 text-[10px] uppercase tracking-wider mb-1">
              <Calendar className="w-3 h-3" />
              Jours actifs
            </div>
            <p className="text-lg sm:text-xl font-bold text-white">
              {totalActiveDays}
            </p>
          </div>

          <div className="bg-[#0b0b10] border border-white/8 rounded-xl px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-gray-500 text-[10px] uppercase tracking-wider mb-1">
              <Tv className="w-3 h-3" />
              Épisodes
            </div>
            <p className="text-lg sm:text-xl font-bold text-white">
              {totalLoggedEpisodes}
            </p>
          </div>

          <div className="bg-[#0b0b10] border border-white/8 rounded-xl px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-gray-500 text-[10px] uppercase tracking-wider mb-1">
              <Flame className="w-3 h-3 text-[#d65353]" />
              Meilleure série
            </div>
            <p className="text-lg sm:text-xl font-bold text-white">
              {bestStreak} j
            </p>
          </div>
        </div>
      </div>

      {/* Grille 53 × 7 avec scroll horizontal fluide sur mobile */}
      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-full">
          {/* Libellés des mois */}
          <div className="flex pl-7 mb-2 relative h-4">
            {monthPositions.map(({ weekIndex, label }) => (
              <span
                key={`${label}-${weekIndex}`}
                className="text-[10px] text-gray-500 absolute whitespace-nowrap"
                style={{ left: `calc(1.75rem + ${weekIndex * 16}px)` }}
              >
                {label}
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            {/* Repères des jours (Lun, Mer, Ven) */}
            <div className="flex flex-col gap-1 text-[10px] text-gray-600 pr-1 pt-0.5 select-none w-5 shrink-0">
              <span className="h-3 leading-3">L</span>
              <span className="h-3 leading-3" />
              <span className="h-3 leading-3">M</span>
              <span className="h-3 leading-3" />
              <span className="h-3 leading-3">V</span>
              <span className="h-3 leading-3" />
              <span className="h-3 leading-3">D</span>
            </div>

            {/* Colonnes des 53 semaines */}
            <div className="flex gap-1">
              {weeks.map((week, weekIdx) => (
                <div key={weekIdx} className="flex flex-col gap-1">
                  {week.map((day) => {
                    if (day.isFuture) {
                      return (
                        <div
                          key={day.dateKey}
                          className="w-3 h-3 rounded-[3px] bg-transparent"
                        />
                      );
                    }

                    const isSelected = selectedDateKey === day.dateKey;
                    const tooltip =
                      day.count > 0
                        ? `${day.count} épisode${day.count > 1 ? "s" : ""} — ${formatReadableDate(day.dateKey)}`
                        : `Aucune activité — ${formatReadableDate(day.dateKey)}`;

                    return (
                      <button
                        key={day.dateKey}
                        type="button"
                        title={tooltip}
                        aria-label={tooltip}
                        onClick={() =>
                          setSelectedDateKey((prev) =>
                            prev === day.dateKey ? null : day.dateKey,
                          )
                        }
                        className={`w-3 h-3 rounded-[3px] border transition-colors ${LEVEL_CLASSES[day.level]} ${
                          isSelected
                            ? "ring-2 ring-white ring-offset-1 ring-offset-[#111116]"
                            : day.isToday
                              ? "ring-1 ring-white/40"
                              : ""
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Légende d'intensité */}
      <div className="flex items-center justify-end gap-2 mt-4 text-[10px] text-gray-500">
        <span>Moins</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={`w-3 h-3 rounded-[3px] border ${LEVEL_CLASSES[level]}`}
          />
        ))}
        <span>Plus</span>
      </div>

      {/* Détail de la journée sélectionnée */}
      {selectedDateKey && (
        <div className="mt-5 pt-5 border-t border-white/8">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#d65353]" />
                <span className="capitalize">
                  {formatReadableDate(selectedDateKey)}
                </span>
              </p>
              <p className="text-sm font-semibold text-white mt-1">
                {selectedDay?.episodesCount
                  ? `${selectedDay.episodesCount} épisode${selectedDay.episodesCount > 1 ? "s" : ""} visionné${selectedDay.episodesCount > 1 ? "s" : ""}`
                  : "Aucun épisode visionné ce jour-là"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedDateKey(null)}
              aria-label="Fermer le détail"
              className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selectedDramas.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selectedDramas.map(([dramaId, info]) => (
                <div
                  key={dramaId}
                  className="flex items-center justify-between gap-3 bg-[#0b0b10] border border-white/8 rounded-xl px-4 py-2.5"
                >
                  <span className="text-xs font-medium text-gray-200 truncate">
                    {info.title || "Sans titre"}
                  </span>
                  <span className="text-[11px] font-semibold text-[#d65353] shrink-0">
                    +{info.episodes} ép.
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

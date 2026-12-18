/**
 * Retourne la date locale actuelle au format YYYY-MM-DD
 */
export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getMonthKey(dateKey = getLocalDateKey()) {
  return dateKey.slice(0, 7);
}

function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function diffInDays(dateKeyA, dateKeyB) {
  const a = parseDateKey(dateKeyA);
  const b = parseDateKey(dateKeyB);
  return Math.round((a - b) / (1000 * 60 * 60 * 24));
}

/**
 * Calcule les métriques d'activité, streaks et totaux cumulables/mensuels
 */
export function computeProgressStats(activityDaysMap = {}, libraryList = [], referenceDate = new Date()) {
  const todayKey = getLocalDateKey(referenceDate);
  const currentMonthKey = getMonthKey(todayKey);

  // Jours actifs triés chronologiquement
  const activeDayKeys = Object.entries(activityDaysMap)
    .filter(([, entry]) => Number(entry?.episodesCount || 0) > 0)
    .map(([key]) => key)
    .sort();

  const totalActiveDays = activeDayKeys.length;
  const totalLoggedEpisodes = activeDayKeys.reduce(
    (sum, key) => sum + Number(activityDaysMap[key]?.episodesCount || 0),
    0,
  );

  // Épisodes et jours actifs du mois en cours
  const monthActiveDays = activeDayKeys.filter(
    (key) => getMonthKey(key) === currentMonthKey,
  );
  const monthEpisodes = monthActiveDays.reduce(
    (sum, key) => sum + Number(activityDaysMap[key]?.episodesCount || 0),
    0,
  );

  // Meilleur streak historique
  let bestStreak = 0;
  let tempStreak = 0;
  for (let i = 0; i < activeDayKeys.length; i += 1) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      tempStreak =
        diffInDays(activeDayKeys[i], activeDayKeys[i - 1]) === 1
          ? tempStreak + 1
          : 1;
    }
    if (tempStreak > bestStreak) bestStreak = tempStreak;
  }

  // Streak actuel (valide si dernière activité = aujourd'hui ou hier)
  let currentStreak = 0;
  if (activeDayKeys.length > 0) {
    const lastActive = activeDayKeys[activeDayKeys.length - 1];
    const daysSinceLast = diffInDays(todayKey, lastActive);
    if (daysSinceLast === 0 || daysSinceLast === 1) {
      currentStreak = 1;
      for (let i = activeDayKeys.length - 1; i > 0; i -= 1) {
        if (diffInDays(activeDayKeys[i], activeDayKeys[i - 1]) === 1) {
          currentStreak += 1;
        } else {
          break;
        }
      }
    }
  }

  // Statistiques de bibliothèque (cumulables = inclut les anciens imports)
  const totalCompletedDramas = libraryList.filter(
    (item) => item?.status === "completed",
  ).length;
  const totalRatedDramas = libraryList.filter(
    (item) => item?.rating !== null && item?.rating !== undefined && Number(item.rating) > 0,
  ).length;
  const totalFavorites = libraryList.filter((item) => Boolean(item?.isFavorite)).length;

  // Statistiques mensuelles STRICTES : ignorent les dates inconnues (null)
  const monthCompletedDramas = libraryList.filter(
    (item) =>
      typeof item?.firstCompletedAt === "string" &&
      item.firstCompletedAt.startsWith(currentMonthKey),
  ).length;

  const monthRatedDramas = libraryList.filter(
    (item) =>
      typeof item?.firstRatedAt === "string" &&
      item.firstRatedAt.startsWith(currentMonthKey),
  ).length;

  return {
    todayKey,
    currentMonthKey,
    totalActiveDays,
    totalLoggedEpisodes,
    bestStreak,
    currentStreak,
    totalCompletedDramas,
    totalRatedDramas,
    totalFavorites,
    monthActiveDaysCount: monthActiveDays.length,
    monthEpisodes,
    monthCompletedDramas,
    monthRatedDramas,
  };
}

/**
 * Définition centralisée des objectifs cumulables et mensuels
 */
export function evaluateObjectives(stats) {
  const cumulative = [
    {
      id: "episodes_50",
      scope: "cumulative",
      category: "Épisodes",
      title: "Premiers marathons",
      description: "Regarder 50 épisodes journalisés sur VIFLIX.",
      current: stats.totalLoggedEpisodes,
      target: 50,
    },
    {
      id: "dramas_5",
      scope: "cumulative",
      category: "Bibliothèque",
      title: "Collectionneur",
      description: "Terminer 5 K-Dramas au total (imports inclus).",
      current: stats.totalCompletedDramas,
      target: 5,
    },
    {
      id: "dramas_15",
      scope: "cumulative",
      category: "Bibliothèque",
      title: "Passionné K-Drama",
      description: "Terminer 15 K-Dramas au total (imports inclus).",
      current: stats.totalCompletedDramas,
      target: 15,
    },
    {
      id: "streak_7",
      scope: "cumulative",
      category: "Régularité",
      title: "Série de 7 jours",
      description: "Regarder au moins 1 épisode pendant 7 jours consécutifs.",
      current: stats.bestStreak,
      target: 7,
    },
    {
      id: "rated_10",
      scope: "cumulative",
      category: "Critique",
      title: "Œil critique",
      description: "Noter 10 K-Dramas dans ta bibliothèque.",
      current: stats.totalRatedDramas,
      target: 10,
    },
  ];

  const monthly = [
    {
      id: `month_days_10_${stats.currentMonthKey}`,
      scope: "monthly",
      monthKey: stats.currentMonthKey,
      category: "Régularité",
      title: "10 jours actifs ce mois",
      description: "Visionner au moins 1 épisode sur 10 jours distincts.",
      current: stats.monthActiveDaysCount,
      target: 10,
    },
    {
      id: `month_episodes_20_${stats.currentMonthKey}`,
      scope: "monthly",
      monthKey: stats.currentMonthKey,
      category: "Rythme",
      title: "20 épisodes ce mois",
      description: "Enregistrer 20 nouveaux épisodes ce mois-ci.",
      current: stats.monthEpisodes,
      target: 20,
    },
    {
      id: `month_completed_2_${stats.currentMonthKey}`,
      scope: "monthly",
      monthKey: stats.currentMonthKey,
      category: "Finitions",
      title: "2 dramas terminés",
      description: "Terminer 2 nouveaux dramas au cours du mois.",
      current: stats.monthCompletedDramas,
      target: 2,
    },
  ];

  const format = (obj) => {
    const progress = Math.min(100, Math.round((obj.current / obj.target) * 100));
    return {
      ...obj,
      progress,
      unlocked: obj.current >= obj.target,
    };
  };

  return {
    cumulative: cumulative.map(format),
    monthly: monthly.map(format),
  };
}

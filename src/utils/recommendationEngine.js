// IDs officiels TMDB pour les séries (TV)
export const GENRE_OPTIONS = [
  { id: "romance", label: "Romance", tmdbIds: [18, 35], keywords: ["romance", "amour", "love"] },
  { id: "thriller", label: "Thriller", tmdbIds: [80, 9648], keywords: ["thriller", "crime", "suspense"] },
  { id: "mystery", label: "Mystère", tmdbIds: [9648], keywords: ["mystery", "mystère", "mystere"] },
  { id: "comedy", label: "Comédie", tmdbIds: [35], keywords: ["comedy", "comédie", "comedie"] },
  { id: "action", label: "Action", tmdbIds: [10759], keywords: ["action", "adventure", "aventure"] },
  { id: "fantasy", label: "Fantastique", tmdbIds: [10765], keywords: ["fantasy", "sci-fi", "fantastique"] },
];

export const MOOD_OPTIONS = [
  {
    id: "captivant",
    label: "Captivant",
    includeIds: [80, 9648, 10759, 10765],
    excludeIds: [],
  },
  {
    id: "reconfortant",
    label: "Réconfortant",
    includeIds: [35, 18, 10751],
    excludeIds: [80, 10759, 9648],
  },
  {
    id: "emouvant",
    label: "Émouvant",
    includeIds: [18],
    excludeIds: [10759],
  },
  {
    id: "sombre",
    label: "Sombre",
    includeIds: [80, 9648],
    excludeIds: [35, 10751],
  },
];

export const DURATION_OPTIONS = [
  { id: "any", label: "Peu importe" },
  { id: "short", label: "Court (1–12 ép.)" },
  { id: "standard", label: "Standard (13–20 ép.)" },
];

const GENRE_LABEL_MAP = {
  18: "Drame",
  35: "Comédie",
  80: "Crime",
  9648: "Mystère",
  10751: "Famille",
  10759: "Action",
  10765: "Fantastique",
};

function getDramaId(drama) {
  return drama?.tmdbId ?? drama?.id ?? null;
}

function getGenreIds(drama) {
  if (Array.isArray(drama?.genre_ids)) return drama.genre_ids;
  if (Array.isArray(drama?.genres)) {
    return drama.genres
      .map((g) => (typeof g === "number" ? g : g?.id))
      .filter((id) => typeof id === "number");
  }
  return [];
}

function getEpisodeCount(drama) {
  const count = drama?.number_of_episodes ?? drama?.totalEpisodes ?? null;
  return typeof count === "number" && count > 0 ? count : null;
}

function getReleaseYear(drama) {
  const date = drama?.first_air_date || drama?.release_date || "";
  return date ? String(date).slice(0, 4) : null;
}

function matchesSelectedGenre(drama, selectedOption) {
  const genreIds = getGenreIds(drama);
  if (selectedOption.tmdbIds.some((id) => genreIds.includes(id))) {
    return true;
  }

  const overview = String(drama?.overview || "").toLowerCase();
  if (selectedOption.id === "romance") {
    return selectedOption.keywords.some((kw) => overview.includes(kw));
  }
  return false;
}

function matchesDuration(drama, durationId) {
  if (durationId === "any") return true;
  const episodes = getEpisodeCount(drama);
  // Si TMDB n'a pas encore renseigné le nombre d'épisodes dans la liste légère, on ne rejette pas le drama
  if (episodes === null) return true;
  if (durationId === "short") return episodes <= 12;
  if (durationId === "standard") return episodes >= 13 && episodes <= 20;
  return true;
}

function buildReason({ drama, matchedGenres, moodOption, durationId }) {
  const parts = [];

  if (matchedGenres.length > 0) {
    parts.push(`Correspond à ${matchedGenres.map((g) => g.label).join(" et ")}`);
  } else if (moodOption) {
    parts.push(`Sélectionné pour une ambiance ${moodOption.label.toLowerCase()}`);
  } else {
    parts.push("Bien noté par la communauté");
  }

  const episodes = getEpisodeCount(drama);
  if (durationId === "short" && episodes !== null && episodes <= 12) {
    parts.push(`format court (${episodes} ép.)`);
  } else if (episodes !== null) {
    parts.push(`${episodes} ép.`);
  }

  const rating = Number(drama?.vote_average || 0);
  if (rating >= 8.2) {
    parts.push(`note solide (${rating.toFixed(1)}/10)`);
  }

  return parts.join(" · ");
}

export function getGenreLabels(drama) {
  return getGenreIds(drama)
    .map((id) => GENRE_LABEL_MAP[id])
    .filter(Boolean)
    .slice(0, 2);
}

export function pickRecommendations({
  catalog = [],
  libraryMap = {},
  ignoredIds = new Set(),
  selectedGenres = [],
  selectedMood = null,
  selectedDuration = "any",
  limit = 3,
}) {
  const moodOption = MOOD_OPTIONS.find((m) => m.id === selectedMood) || null;
  const genreOptions = GENRE_OPTIONS.filter((g) => selectedGenres.includes(g.id));

  const candidates = catalog
    .filter((drama) => {
      const id = getDramaId(drama);
      if (id === null) return false;
      if (libraryMap?.[id]) return false;
      if (ignoredIds.has(id)) return false;
      if (!matchesDuration(drama, selectedDuration)) return false;

      const genreIds = getGenreIds(drama);
      if (
        moodOption &&
        moodOption.excludeIds.length > 0 &&
        moodOption.excludeIds.some((ex) => genreIds.includes(ex))
      ) {
        return false;
      }
      return true;
    })
    .map((drama) => {
      const genreIds = getGenreIds(drama);
      const matchedGenres = genreOptions.filter((opt) =>
        matchesSelectedGenre(drama, opt),
      );

      let score = 0;
      score += matchedGenres.length * 40;

      if (moodOption) {
        const moodMatches = moodOption.includeIds.filter((id) =>
          genreIds.includes(id),
        ).length;
        score += moodMatches * 18;
      }

      const rating = Number(drama?.vote_average || 0);
      const popularity = Number(drama?.popularity || 0);
      score += rating * 4;
      score += Math.min(popularity / 15, 10);

      // Si des genres sont sélectionnés mais aucun ne correspond, on écarte
      if (genreOptions.length > 0 && matchedGenres.length === 0) {
        return null;
      }

      return {
        drama,
        id: getDramaId(drama),
        year: getReleaseYear(drama),
        episodes: getEpisodeCount(drama),
        genres: getGenreLabels(drama),
        score,
        rating,
        popularity,
        reason: buildReason({
          drama,
          matchedGenres,
          moodOption,
          durationId: selectedDuration,
        }),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  if (candidates.length <= limit) {
    return candidates;
  }

  // Échantillonnage varié : 1 valeur sûre, 1 solide intermédiaire, 1 pépite mieux notée que connue
  const picks = [];
  const usedIds = new Set();

  const pickFrom = (pool) => {
    const available = pool.filter((item) => !usedIds.has(item.id));
    if (available.length === 0) return;
    const chosen = available[Math.floor(Math.random() * available.length)];
    picks.push(chosen);
    usedIds.add(chosen.id);
  };

  // Slot 1 : top pertinence / valeur sûre
  pickFrom(candidates.slice(0, Math.min(6, candidates.length)));

  // Slot 2 : milieu de tableau (moins prévisible)
  const midStart = Math.min(4, Math.floor(candidates.length * 0.25));
  const midEnd = Math.min(candidates.length, Math.max(midStart + 6, Math.floor(candidates.length * 0.65)));
  pickFrom(candidates.slice(midStart, midEnd));

  // Slot 3 : pépite bien notée mais moins populaire
  const sortedByGem = [...candidates].sort(
    (a, b) => b.rating - b.popularity / 100 - (a.rating - a.popularity / 100),
  );
  pickFrom(sortedByGem.slice(0, Math.min(10, sortedByGem.length)));

  // Complète si besoin
  for (const item of candidates) {
    if (picks.length >= limit) break;
    if (!usedIds.has(item.id)) {
      picks.push(item);
      usedIds.add(item.id);
    }
  }

  return picks;
}

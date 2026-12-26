const STATUS_LABELS = {
  plan_to_watch: "À voir",
  watching: "En cours",
  completed: "Terminés",
  paused: "En pause",
  dropped: "Abandonnés",
};

const NON_LOCAL_REQUEST = [
  /\b(analyse|analyser|analyses|etudie|etudier|compare|comparer|bilan|diagnostic|insight|profil)\b/,
  /\b(recommande|recommander|recommandation|suggere|suggerer|suggestion|conseille|conseiller|conseil|devrais|devrait|devrions|devraient|priorite|prioriser|choisir|selectionne|meilleur|recommend|suggest|advise)\b/,
  /\b(import|importe|importer|importation|ajoute|ajouter|additionne|modifie|modifier|change|changer|mets|met|mise a jour|mettre a jour|marque|marquer|supprime|supprimer|retire|retirer|note|noter|enregistre|enregistrer)\b/,
];

const CONSULTATION_REQUEST =
  /\b(montre|montrez|affiche|affichez|voir|consulte|consulter|ouvre|ouvrir|liste|lister|donne|donnez|quels?|quelles?|quelle|qu'est|quoi|what|which|show|display|list|view|browse|open)\b/;

const STATUSES = Object.keys(STATUS_LABELS);

function normalizeCommand(command) {
  return command
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getLibraryEntries(libraryMap) {
  if (!libraryMap || typeof libraryMap !== "object") return [];

  return Object.entries(libraryMap)
    .filter(([, entry]) => entry && typeof entry === "object")
    .map(([key, entry]) => ({
      ...entry,
      id: entry.tmdbId ?? Number(key),
    }));
}

function getLocalResult(intent, entries) {
  const countByStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const drama of entries) {
    if (Object.hasOwn(countByStatus, drama.status)) {
      countByStatus[drama.status] += 1;
    }
  }

  const results = {
    show_library: {
      title: "Ma bibliothèque",
      message: entries.length
        ? `${entries.length} drama${entries.length > 1 ? "s" : ""} dans ta bibliothèque.`
        : "Ta bibliothèque est vide.",
      tab: "library",
      dramas: entries,
    },
    count_library: {
      title: "Ma bibliothèque",
      message: `Ta bibliothèque contient ${entries.length} drama${entries.length > 1 ? "s" : ""}. Répartition : ${STATUSES.map(
        (status) => `${STATUS_LABELS[status]} : ${countByStatus[status]}`,
      ).join(" · ")}.`,
      tab: "library",
      dramas: [],
      countByStatus,
    },
  };

  const statusIntents = {
    show_watching: {
      status: "watching",
      title: "Dramas en cours",
      emptyMessage: "Aucun drama en cours.",
    },
    show_completed: {
      status: "completed",
      title: "Dramas terminés",
      emptyMessage: "Aucun drama terminé.",
    },
    show_paused: {
      status: "paused",
      title: "Dramas en pause",
      emptyMessage: "Aucun drama en pause.",
    },
    show_to_resume: {
      status: "paused",
      title: "Dramas à reprendre",
      emptyMessage: "Aucun drama en pause à reprendre.",
    },
    show_favorites: {
      favorite: true,
      title: "Mes favoris",
      emptyMessage: "Aucun drama dans tes favoris.",
    },
  };

  if (results[intent]) return { intent, ...results[intent] };

  const config = statusIntents[intent];
  if (!config) return null;

  const dramas = entries.filter((drama) =>
    config.favorite ? Boolean(drama.isFavorite) : drama.status === config.status,
  );
  return {
    intent,
    title: config.title,
    message: dramas.length
      ? `${dramas.length} drama${dramas.length > 1 ? "s" : ""}.`
      : config.emptyMessage,
    tab: config.favorite ? "favorites" : config.status,
    dramas,
  };
}

export function resolveLocalIntent(command, libraryMap = {}) {
  if (typeof command !== "string" || !command.trim()) return null;

  const normalized = normalizeCommand(command);
  if (NON_LOCAL_REQUEST.some((pattern) => pattern.test(normalized))) return null;

  const asksForCount =
    /\b(combien|nombre de|compte|compter|decompte|repartition|count|how many|number of)\b/.test(
      normalized,
    );
  let intent = null;

  if (asksForCount) {
    intent = "count_library";
  } else if (
    /\b(a reprendre|reprendre|a continuer|to resume|pick up where)\b/.test(
      normalized,
    )
  ) {
    intent = "show_to_resume";
  } else if (/\b(favori|favoris|favorites?)\b/.test(normalized)) {
    intent = "show_favorites";
  } else if (
    /\b(en pause|pauses?|suspendu|suspendus|paused)\b/.test(normalized)
  ) {
    intent = "show_paused";
  } else if (
    /\b(en cours|actuellement|je regarde|watching|currently watching)\b/.test(
      normalized,
    )
  ) {
    intent = "show_watching";
  } else if (
    /\b(termine|termines|termines|fini|finis|completed|watched)\b/.test(
      normalized,
    )
  ) {
    intent = "show_completed";
  } else if (
    /\b(bibliotheque|ma liste|mes dramas|my library|my list)\b/.test(
      normalized,
    )
  ) {
    intent = "show_library";
  }

  if (
    !intent ||
    (!asksForCount &&
      !CONSULTATION_REQUEST.test(normalized) &&
      !/\b(ma liste|mes favoris|my list|my favorites)\b/.test(normalized))
  ) {
    return null;
  }

  return getLocalResult(intent, getLibraryEntries(libraryMap));
}

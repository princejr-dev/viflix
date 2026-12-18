import { useEffect, useState, useCallback } from "react";
import {
  collection,
  doc,
  onSnapshot,
  arrayUnion,
  deleteDoc,
  writeBatch,
  getDocs,
  serverTimestamp,
  increment,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { LibraryContext, useAuth } from "./contexts";

const GUEST_STORAGE_KEY = "viflix_guest_library_v1";
const GUEST_ACTIVITY_KEY = "viflix_guest_activity_days_v1";

function getMonthKeyFromDateKey(dateKey) {
  return dateKey.slice(0, 7); // YYYY-MM
}

function normalizeDramaData(movie, overrides = {}) {
  const totalEp = movie.number_of_episodes || movie.totalEpisodes || null;
  const status = overrides.status || "plan_to_watch";
  const nowIso = new Date().toISOString();
  const hasRating = overrides.rating !== undefined && overrides.rating !== null;

  return {
    tmdbId: Number(movie.id || movie.tmdbId),
    name: movie.name || movie.title || "Sans titre",
    original_name: movie.original_name || "",
    poster_path: movie.poster_path || null,
    backdrop_path: movie.backdrop_path || null,
    vote_average: movie.vote_average ?? 0,
    first_air_date: movie.first_air_date || "",
    totalEpisodes: totalEp,
    status,
    currentEpisode:
      overrides.currentEpisode !== undefined
        ? overrides.currentEpisode
        : status === "completed" && totalEp
          ? totalEp
          : 0,
    rating: overrides.rating !== undefined ? overrides.rating : null,
    isFavorite: overrides.isFavorite ?? false,
    notes: overrides.notes ?? "",
    // Horodatages figés (jamais inventés pour l'existant, créés uniquement sur action réelle)
    firstRatedAt: hasRating ? nowIso : null,
    firstCompletedAt: status === "completed" ? nowIso : null,
    watchedEpisodeKeys: Array.isArray(overrides.watchedEpisodeKeys)
      ? overrides.watchedEpisodeKeys
      : [],
  };
}

function loadInitialGuestLibrary() {
  try {
    const savedGuest = localStorage.getItem(GUEST_STORAGE_KEY);
    if (savedGuest) {
      return JSON.parse(savedGuest);
    }

    const legacyWatched = JSON.parse(
      localStorage.getItem("viflix_watched_v2") || "[]",
    );
    const legacyCustom = JSON.parse(
      localStorage.getItem("viflix_custom_dramas") || "[]",
    );
    const initialMap = {};

    legacyCustom.forEach((m) => {
      if (m?.id)
        initialMap[m.id] = normalizeDramaData(m, { status: "plan_to_watch" });
    });
    legacyWatched.forEach((m) => {
      if (m?.id)
        initialMap[m.id] = normalizeDramaData(m, { status: "completed" });
    });

    if (Object.keys(initialMap).length > 0) {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(initialMap));
    }
    return initialMap;
  } catch {
    return {};
  }
}

function loadInitialGuestActivity() {
  try {
    const saved = localStorage.getItem(GUEST_ACTIVITY_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

// Fonction externe pure pour la migration : isolée du cycle de rendu React
async function runLegacyMigration(uid, onMigratingStateChange, onGuestCleared) {
  const rawWatched = localStorage.getItem("viflix_watched_v2");
  const rawCustom = localStorage.getItem("viflix_custom_dramas");
  const rawGuest = localStorage.getItem(GUEST_STORAGE_KEY);
  const rawGuestActivity = localStorage.getItem(GUEST_ACTIVITY_KEY);

  if (!rawWatched && !rawCustom && !rawGuest && !rawGuestActivity) return;

  onMigratingStateChange(true);
  try {
    const watchedList = rawWatched ? JSON.parse(rawWatched) : [];
    const customList = rawCustom ? JSON.parse(rawCustom) : [];
    const guestMap = rawGuest ? JSON.parse(rawGuest) : {};
    const guestActivityMap = rawGuestActivity
      ? JSON.parse(rawGuestActivity)
      : {};

    const libColRef = collection(db, "users", uid, "library");
    const existingSnap = await getDocs(libColRef);
    const existingIds = new Set(existingSnap.docs.map((d) => Number(d.id)));

    const toMigrate = new Map();

    customList.forEach((m) => {
      if (m?.id && !existingIds.has(Number(m.id))) {
        toMigrate.set(
          Number(m.id),
          normalizeDramaData(m, { status: "plan_to_watch" }),
        );
      }
    });

    watchedList.forEach((m) => {
      if (m?.id && !existingIds.has(Number(m.id))) {
        toMigrate.set(
          Number(m.id),
          normalizeDramaData(m, { status: "completed" }),
        );
      }
    });

    Object.values(guestMap).forEach((entry) => {
      const id = Number(entry?.tmdbId);
      if (id && !existingIds.has(id)) {
        toMigrate.set(id, entry);
      }
    });

    const items = Array.from(toMigrate.values());

    for (let i = 0; i < items.length; i += 400) {
      const chunk = items.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach((item) => {
        const ref = doc(db, "users", uid, "library", String(item.tmdbId));
        batch.set(ref, {
          ...item,
          migratedFromLocal: true,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    // Migration du journal d'activité invité vers Firestore (sans doublons)
    const activityEntries = Object.entries(guestActivityMap);
    if (activityEntries.length > 0) {
      const activityColRef = collection(db, "users", uid, "activity_days");
      const existingActSnap = await getDocs(activityColRef);
      const existingActMap = {};
      existingActSnap.forEach((d) => {
        existingActMap[d.id] = d.data();
      });

      const batch = writeBatch(db);
      activityEntries.forEach(([dateKey, guestDay]) => {
        const existingDay = existingActMap[dateKey];
        const mergedKeys = Array.from(
          new Set([
            ...(existingDay?.episodeKeys || []),
            ...(guestDay?.episodeKeys || []),
          ]),
        );
        const mergedDramas = { ...(existingDay?.dramas || {}) };

        Object.entries(guestDay?.dramas || {}).forEach(([dId, info]) => {
          const prevCount = mergedDramas[dId]?.episodes || 0;
          mergedDramas[dId] = {
            title: info.title || mergedDramas[dId]?.title || "Sans titre",
            episodes: Math.max(prevCount, info.episodes || 0),
          };
        });

        const dayRef = doc(db, "users", uid, "activity_days", dateKey);
        batch.set(
          dayRef,
          {
            date: dateKey,
            monthKey: getMonthKeyFromDateKey(dateKey),
            episodeKeys: mergedKeys,
            episodesCount: mergedKeys.length,
            dramas: mergedDramas,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      });
      await batch.commit();
      localStorage.removeItem(GUEST_ACTIVITY_KEY);
    }

    if (rawWatched || rawCustom) {
      localStorage.setItem(
        "viflix_legacy_backup",
        JSON.stringify({
          archivedAt: new Date().toISOString(),
          watchedList,
          customList,
        }),
      );
      localStorage.removeItem("viflix_watched_v2");
      localStorage.removeItem("viflix_custom_dramas");
    }
    if (rawGuest) {
      localStorage.removeItem(GUEST_STORAGE_KEY);
      onGuestCleared();
    }
  } catch (error) {
    console.error(
      "Erreur pendant la migration (données locales conservées) :",
      error,
    );
  } finally {
    onMigratingStateChange(false);
  }
}

export function LibraryProvider({ children }) {
  const { user } = useAuth();
  const [guestLibraryMap, setGuestLibraryMap] = useState(
    loadInitialGuestLibrary,
  );
  const [guestActivityMap, setGuestActivityMap] = useState(
    loadInitialGuestActivity,
  );
  const [cloudLibraryMap, setCloudLibraryMap] = useState({});
  const [cloudActivityMap, setCloudActivityMap] = useState({});
  const [cloudLoading, setCloudLoading] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);

  // Écoute temps réel Firestore (library + activity_days) et migration différée
  useEffect(() => {
    if (!user) return;

    let isSubscribed = true;
    const libColRef = collection(db, "users", user.uid, "library");
    const activityColRef = collection(db, "users", user.uid, "activity_days");

    const migrationTimer = setTimeout(() => {
      runLegacyMigration(
        user.uid,
        (status) => {
          if (isSubscribed) setIsMigrating(status);
        },
        () => {
          if (isSubscribed) {
            setGuestLibraryMap({});
            setGuestActivityMap({});
          }
        },
      );
    }, 0);

    const unsubscribeLib = onSnapshot(
      libColRef,
      (snapshot) => {
        if (!isSubscribed) return;
        const nextMap = {};
        snapshot.forEach((docSnap) => {
          nextMap[docSnap.id] = docSnap.data();
        });
        setCloudLibraryMap(nextMap);
        setCloudLoading(false);
      },
      (error) => {
        console.error("Erreur synchronisation library Firestore :", error);
        if (isSubscribed) setCloudLoading(false);
      },
    );

    const unsubscribeActivity = onSnapshot(
      activityColRef,
      (snapshot) => {
        if (!isSubscribed) return;
        const nextAct = {};
        snapshot.forEach((docSnap) => {
          nextAct[docSnap.id] = docSnap.data();
        });
        setCloudActivityMap(nextAct);
      },
      (error) => {
        console.error(
          "Erreur synchronisation activity_days Firestore :",
          error,
        );
      },
    );

    return () => {
      isSubscribed = false;
      clearTimeout(migrationTimer);
      unsubscribeLib();
      unsubscribeActivity();
    };
  }, [user]);

  const libraryMap = user ? cloudLibraryMap : guestLibraryMap;
  const activityDaysMap = user ? cloudActivityMap : guestActivityMap;
  const libraryLoading = user ? cloudLoading : false;

  const upsertDrama = useCallback(
    async (movie, updates = {}, options = {}) => {
      const { skipActivityLog = false } = options;
      const id = Number(movie?.id || movie?.tmdbId);
      if (!id) return;

      const existing = libraryMap[id] || null;
      const prevEpisode = Number(existing?.currentEpisode || 0);
      const totalEpisodes =
        updates.totalEpisodes ??
        existing?.totalEpisodes ??
        movie?.number_of_episodes ??
        null;

      const nextStatus = updates.status ?? existing?.status ?? "plan_to_watch";
      const nextEpisode =
        updates.currentEpisode !== undefined
          ? Number(updates.currentEpisode)
          : nextStatus === "completed" && totalEpisodes
            ? Number(totalEpisodes)
            : prevEpisode;

      const nextRating =
        updates.rating !== undefined
          ? updates.rating
          : (existing?.rating ?? null);

      const now = new Date();
      const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const monthKey = getMonthKeyFromDateKey(dateKey);

      // 1. Clés d'épisodes uniques (toujours enregistrées, même lors d'un import)
      const prevWatchedKeys = Array.isArray(existing?.watchedEpisodeKeys)
        ? existing.watchedEpisodeKeys
        : [];
      const watchedKeySet = new Set(prevWatchedKeys);

      const candidateKeys = [];
      if (nextEpisode > prevEpisode) {
        for (let ep = prevEpisode + 1; ep <= nextEpisode; ep += 1) {
          const key = `${id}:ep:${ep}`;
          if (!watchedKeySet.has(key)) {
            candidateKeys.push(key);
            watchedKeySet.add(key);
          }
        }
      }

      // Vide si skipActivityLog === true (aucune activité datée du jour)
      const keysToLog = skipActivityLog ? [] : candidateKeys;

      // 2. Dates fixes : restent null si l'action vient d'un import sans date connue
      const hasValidRating =
        nextRating !== null &&
        nextRating !== undefined &&
        Number(nextRating) > 0;

      const firstRatedAt = existing?.firstRatedAt
        ? existing.firstRatedAt
        : hasValidRating && !skipActivityLog
          ? dateKey
          : null;

      const firstCompletedAt = existing?.firstCompletedAt
        ? existing.firstCompletedAt
        : nextStatus === "completed" && !skipActivityLog
          ? dateKey
          : null;

      const dramaName =
        updates.name ||
        existing?.name ||
        movie?.name ||
        movie?.title ||
        "Sans titre";

      const basePayload = {
        ...(existing || {}),
        ...updates,
        tmdbId: id,
        name: dramaName,
        original_name:
          updates.original_name ??
          existing?.original_name ??
          movie?.original_name ??
          "",
        poster_path:
          updates.poster_path ??
          existing?.poster_path ??
          movie?.poster_path ??
          null,
        backdrop_path:
          updates.backdrop_path ??
          existing?.backdrop_path ??
          movie?.backdrop_path ??
          null,
        vote_average:
          updates.vote_average ??
          existing?.vote_average ??
          movie?.vote_average ??
          0,
        first_air_date:
          updates.first_air_date ??
          existing?.first_air_date ??
          movie?.first_air_date ??
          "",
        totalEpisodes,
        status: nextStatus,
        currentEpisode: nextEpisode,
        rating: nextRating,
        isFavorite: updates.isFavorite ?? existing?.isFavorite ?? false,
        notes: updates.notes ?? existing?.notes ?? "",
        watchedEpisodeKeys: Array.from(watchedKeySet),
        firstRatedAt,
        firstCompletedAt,
        importedWithoutDate: skipActivityLog
          ? true
          : Boolean(existing?.importedWithoutDate),
      };

      // Mode invité (localStorage)
      if (!user) {
        setGuestLibraryMap((prev) => {
          const nextMap = { ...prev, [id]: basePayload };
          localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(nextMap));
          return nextMap;
        });

        if (keysToLog.length > 0) {
          setGuestActivityMap((prev) => {
            const cachedDay = prev[dateKey] || {
              date: dateKey,
              monthKey,
              episodeKeys: [],
              episodesCount: 0,
              dramas: {},
            };
            const cachedKeys = Array.isArray(cachedDay.episodeKeys)
              ? cachedDay.episodeKeys
              : [];
            const trulyNewKeys = keysToLog.filter(
              (k) => !cachedKeys.includes(k),
            );
            if (trulyNewKeys.length === 0) return prev;

            const prevDramaCount = cachedDay.dramas?.[id]?.episodes || 0;
            const nextAct = {
              ...prev,
              [dateKey]: {
                ...cachedDay,
                date: dateKey,
                monthKey,
                episodeKeys: [...cachedKeys, ...trulyNewKeys],
                episodesCount:
                  (cachedDay.episodesCount || 0) + trulyNewKeys.length,
                dramas: {
                  ...(cachedDay.dramas || {}),
                  [id]: {
                    title: dramaName,
                    episodes: prevDramaCount + trulyNewKeys.length,
                  },
                },
              },
            };
            localStorage.setItem(GUEST_ACTIVITY_KEY, JSON.stringify(nextAct));
            return nextAct;
          });
        }
        return;
      }

      // Mode connecté (Firestore avec writeBatch compatible hors ligne)
      const dramaDocRef = doc(db, "users", user.uid, "library", String(id));
      const batch = writeBatch(db);

      batch.set(
        dramaDocRef,
        {
          ...basePayload,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      if (keysToLog.length > 0) {
        const dayDocRef = doc(db, "users", user.uid, "activity_days", dateKey);
        const cachedDay = activityDaysMap[dateKey];
        const cachedDayKeys = Array.isArray(cachedDay?.episodeKeys)
          ? cachedDay.episodeKeys
          : [];
        const trulyNewKeys = keysToLog.filter(
          (k) => !cachedDayKeys.includes(k),
        );
        const addedCount = trulyNewKeys.length;
        const prevDramaCount = cachedDay?.dramas?.[id]?.episodes || 0;

        if (addedCount > 0) {
          batch.set(
            dayDocRef,
            {
              date: dateKey,
              monthKey,
              episodeKeys: arrayUnion(...trulyNewKeys),
              episodesCount: increment(addedCount),
              dramas: {
                ...(cachedDay?.dramas || {}),
                [id]: {
                  title: dramaName,
                  episodes: prevDramaCount + addedCount,
                },
              },
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        }
      }

      await batch.commit();
    },
    [libraryMap, activityDaysMap, user],
  );

  const removeDrama = useCallback(
    async (tmdbId) => {
      const id = Number(tmdbId);
      if (!user) {
        setGuestLibraryMap((prev) => {
          const nextMap = { ...prev };
          delete nextMap[id];
          localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(nextMap));
          return nextMap;
        });
        return;
      }

      const docRef = doc(db, "users", user.uid, "library", String(id));
      await deleteDoc(docRef);
    },
    [user],
  );

  const getDramaEntry = useCallback(
    (tmdbId) => libraryMap[Number(tmdbId)] || null,
    [libraryMap],
  );

  return (
    <LibraryContext.Provider
      value={{
        libraryMap,
        libraryList: Object.values(libraryMap),
        activityDaysMap,
        activityDaysList: Object.values(activityDaysMap),
        libraryLoading,
        isMigrating,
        upsertDrama,
        removeDrama,
        getDramaEntry,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

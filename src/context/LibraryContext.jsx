import { useEffect, useState, useCallback } from "react";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  writeBatch,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { LibraryContext, useAuth } from "./contexts";

const GUEST_STORAGE_KEY = "viflix_guest_library_v1";

function normalizeDramaData(movie, overrides = {}) {
  const totalEp = movie.number_of_episodes || movie.totalEpisodes || null;
  const status = overrides.status || "plan_to_watch";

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

// Fonction externe pure pour la migration : isolée du cycle de rendu React
async function runLegacyMigration(uid, onMigratingStateChange, onGuestCleared) {
  const rawWatched = localStorage.getItem("viflix_watched_v2");
  const rawCustom = localStorage.getItem("viflix_custom_dramas");
  const rawGuest = localStorage.getItem(GUEST_STORAGE_KEY);

  if (!rawWatched && !rawCustom && !rawGuest) return;

  onMigratingStateChange(true);
  try {
    const watchedList = rawWatched ? JSON.parse(rawWatched) : [];
    const customList = rawCustom ? JSON.parse(rawCustom) : [];
    const guestMap = rawGuest ? JSON.parse(rawGuest) : {};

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
  const [cloudLibraryMap, setCloudLibraryMap] = useState({});
  const [cloudLoading, setCloudLoading] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);

  // Écoute temps réel Firestore et déclenchement différé de la migration
  useEffect(() => {
    if (!user) return;

    let isSubscribed = true;
    const libColRef = collection(db, "users", user.uid, "library");

    // Déclenchement dans une tâche macro (setTimeout) pour isoler l'état React du cycle de rendu
    const migrationTimer = setTimeout(() => {
      runLegacyMigration(
        user.uid,
        (status) => {
          if (isSubscribed) setIsMigrating(status);
        },
        () => {
          if (isSubscribed) setGuestLibraryMap({});
        },
      );
    }, 0);

    const unsubscribe = onSnapshot(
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
        console.error("Erreur synchronisation Firestore :", error);
        if (isSubscribed) setCloudLoading(false);
      },
    );

    return () => {
      isSubscribed = false;
      clearTimeout(migrationTimer);
      unsubscribe();
    };
  }, [user]);

  const libraryMap = user ? cloudLibraryMap : guestLibraryMap;
  const libraryLoading = user ? cloudLoading : false;

  const upsertDrama = useCallback(
    async (movie, updates = {}) => {
      const id = Number(movie.id || movie.tmdbId);
      const existing = libraryMap[id];

      const base = existing
        ? { ...existing, ...updates }
        : normalizeDramaData(movie, updates);

      if (
        updates.status === "completed" &&
        base.totalEpisodes &&
        !updates.currentEpisode
      ) {
        base.currentEpisode = base.totalEpisodes;
      }
      if (
        updates.currentEpisode !== undefined &&
        base.totalEpisodes &&
        updates.currentEpisode >= base.totalEpisodes &&
        base.status === "watching"
      ) {
        base.status = "completed";
      }

      if (!user) {
        setGuestLibraryMap((prev) => {
          const nextMap = { ...prev, [id]: base };
          localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(nextMap));
          return nextMap;
        });
        return;
      }

      const docRef = doc(db, "users", user.uid, "library", String(id));
      await setDoc(
        docRef,
        {
          ...base,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    },
    [libraryMap, user],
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

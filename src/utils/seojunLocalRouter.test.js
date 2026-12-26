import assert from "node:assert/strict";
import test from "node:test";
import { resolveLocalIntent } from "./seojunLocalRouter.js";

const libraryMap = {
  101: {
    tmdbId: 101,
    name: "Drama en cours",
    status: "watching",
    isFavorite: true,
  },
  202: {
    tmdbId: 202,
    name: "Drama terminé",
    status: "completed",
    isFavorite: false,
  },
  303: {
    tmdbId: 303,
    name: "Drama en pause",
    status: "paused",
    isFavorite: true,
  },
  404: {
    tmdbId: 404,
    name: "Drama à voir",
    status: "plan_to_watch",
    isFavorite: false,
  },
};

test("resolves all seven local consultation intents from the library map", () => {
  const cases = [
    ["Montre-moi ma liste", "show_library", "library", 4],
    ["Combien de dramas dans ma bibliothèque ?", "count_library", "library", 0],
    ["Montre mes dramas en cours", "show_watching", "watching", 1],
    ["Quels dramas sont terminés ?", "show_completed", "completed", 1],
    ["Affiche les dramas en pause", "show_paused", "paused", 1],
    ["Quels sont mes favoris ?", "show_favorites", "favorites", 2],
    ["Quels dramas à reprendre ?", "show_to_resume", "paused", 1],
  ];

  for (const [command, intent, tab, dramaCount] of cases) {
    const result = resolveLocalIntent(command, libraryMap);
    assert.equal(result?.intent, intent, command);
    assert.equal(result?.tab, tab, command);
    assert.equal(result?.dramas.length, dramaCount, command);
  }
});

test("counts all known statuses, including zero-count statuses and empty libraries", () => {
  const result = resolveLocalIntent("Combien de dramas ?", libraryMap);
  assert.equal(result?.message.includes("4 dramas"), true);
  assert.deepEqual(result?.countByStatus, {
    plan_to_watch: 1,
    watching: 1,
    completed: 1,
    paused: 1,
    dropped: 0,
  });

  const emptyResult = resolveLocalIntent("Montre-moi ma liste", {});
  assert.equal(emptyResult?.intent, "show_library");
  assert.equal(emptyResult?.dramas.length, 0);
  assert.match(emptyResult?.message, /vide/);

  const emptyCount = resolveLocalIntent("Combien de dramas ?", {});
  assert.deepEqual(emptyCount?.countByStatus, {
    plan_to_watch: 0,
    watching: 0,
    completed: 0,
    paused: 0,
    dropped: 0,
  });
});

test("leaves analysis, recommendations, imports, modifications, and unknown requests to Seojun", () => {
  const commands = [
    "Analyse ma liste de dramas",
    "Recommande-moi des dramas en pause",
    "Quels dramas devrais-je reprendre en priorité ?",
    "Importe cette liste de dramas",
    "Change le statut de ce drama",
    "Fais quelque chose d'inattendu",
  ];

  for (const command of commands) {
    assert.equal(resolveLocalIntent(command, libraryMap), null, command);
  }
});

test("distinguishes a paused-drama lookup from a resume-priority recommendation", () => {
  assert.equal(
    resolveLocalIntent("Quels dramas à reprendre ?", libraryMap)?.intent,
    "show_to_resume",
  );
  assert.equal(
    resolveLocalIntent(
      "Quels dramas devrais-je reprendre en priorité ?",
      libraryMap,
    ),
    null,
  );
});

import { SeojunAgentError } from "./seojunAgentCore.js";

export async function applyConfirmedViflixTask(
  task,
  { confirmed, libraryMap, upsertDrama },
) {
  if (confirmed !== true) {
    throw new SeojunAgentError("confirmation_required", 400);
  }

  if (
    !task ||
    !["needs_review", "auto_applied"].includes(task.status) ||
    task.payload?.action !== "upsertDrama"
  ) {
    throw new SeojunAgentError("task_not_applicable", 400);
  }

  if (!Number.isSafeInteger(task.tmdbId) || task.tmdbId <= 0) {
    throw new SeojunAgentError("tmdb_match_required", 400);
  }

  const existing = Boolean(libraryMap?.[task.tmdbId]);
  if (task.type === "import_drama" && existing) {
    throw new SeojunAgentError("already_in_library", 409);
  }
  if (task.type === "enrich_metadata" && !existing) {
    throw new SeojunAgentError("library_entry_missing", 409);
  }
  if (!["import_drama", "enrich_metadata"].includes(task.type)) {
    throw new SeojunAgentError("task_not_applicable", 400);
  }

  const updates = task.payload.updates;
  await upsertDrama(
    { id: task.tmdbId, tmdbId: task.tmdbId, ...updates },
    updates,
    { skipActivityLog: task.payload.skipActivityLog },
  );

  return { applied: true };
}

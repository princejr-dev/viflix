const TASK_TYPES = new Set([
  "import_drama",
  "enrich_metadata",
  "suggest_complete",
  "resume_nudge",
]);
const TASK_STATUSES = new Set(["auto_applied", "needs_review"]);
const MAX_REQUEST_BODY_BYTES = 16_000;
const UPDATE_FIELDS = new Set([
  "name",
  "original_name",
  "poster_path",
  "backdrop_path",
  "vote_average",
  "first_air_date",
  "totalEpisodes",
  "status",
]);

export class SeojunAgentError extends Error {
  constructor(code, status = 0) {
    super(code);
    this.name = "SeojunAgentError";
    this.code = code;
    this.status = status;
  }
}

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value, expectedKeys) {
  return (
    Object.keys(value).length === expectedKeys.length &&
    expectedKeys.every((key) => Object.prototype.hasOwnProperty.call(value, key))
  );
}

function validateTask(task) {
  if (
    !isRecord(task) ||
    !hasExactKeys(task, ["type", "tmdbId", "query", "payload", "status", "reason"]) ||
    !TASK_TYPES.has(task.type) ||
    !TASK_STATUSES.has(task.status) ||
    typeof task.query !== "string" ||
    typeof task.reason !== "string" ||
    !(
      task.tmdbId === null ||
      (Number.isSafeInteger(task.tmdbId) && task.tmdbId > 0)
    ) ||
    !isRecord(task.payload) ||
    !hasExactKeys(task.payload, ["action", "updates", "skipActivityLog"]) ||
    !["upsertDrama", "notify"].includes(task.payload.action) ||
    typeof task.payload.skipActivityLog !== "boolean" ||
    !isRecord(task.payload.updates) ||
    Object.keys(task.payload.updates).some((key) => !UPDATE_FIELDS.has(key))
  ) {
    throw new SeojunAgentError("invalid_response", 502);
  }

  const { action, skipActivityLog, updates } = task.payload;
  const isValidImport =
    task.type === "import_drama" &&
    action === "upsertDrama" &&
    skipActivityLog === true &&
    (task.tmdbId !== null || Object.keys(updates).length === 0);
  const isValidEnrichment =
    task.type === "enrich_metadata" &&
    task.tmdbId !== null &&
    action === "upsertDrama" &&
    skipActivityLog === false &&
    Object.keys(updates).length > 0;
  const isValidNotification =
    ["suggest_complete", "resume_nudge"].includes(task.type) &&
    task.tmdbId !== null &&
    action === "notify" &&
    skipActivityLog === false &&
    Object.keys(updates).length === 0;

  if (!isValidImport && !isValidEnrichment && !isValidNotification) {
    throw new SeojunAgentError("invalid_response", 502);
  }

  return task;
}

export function validateSeojunTasksResponse(value) {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ["tasks"]) ||
    !Array.isArray(value.tasks)
  ) {
    throw new SeojunAgentError("invalid_response", 502);
  }

  return value.tasks.map(validateTask);
}

function normalizeBaseUrl(baseUrl) {
  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    throw new SeojunAgentError("configuration_missing");
  }

  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new SeojunAgentError("configuration_invalid");
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new SeojunAgentError("configuration_invalid");
  }

  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

export function createSeojunAgentService({
  baseUrl,
  getCurrentUser,
  fetchImpl = globalThis.fetch,
}) {
  async function request(endpoint, body) {
    const serializedBody = JSON.stringify(body);
    if (new TextEncoder().encode(serializedBody).byteLength > MAX_REQUEST_BODY_BYTES) {
      throw new SeojunAgentError("request_body_too_large", 413);
    }

    const user = getCurrentUser();
    if (!user || typeof user.getIdToken !== "function") {
      throw new SeojunAgentError("unauthorized", 401);
    }

    let token;
    try {
      token = await user.getIdToken();
    } catch {
      throw new SeojunAgentError("token_unavailable", 503);
    }
    if (typeof token !== "string" || !token) {
      throw new SeojunAgentError("unauthorized", 401);
    }

    const url = `${normalizeBaseUrl(baseUrl)}/api/v1/agent/${endpoint}`;
    let response;
    try {
      response = await fetchImpl(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: serializedBody,
      });
    } catch {
      throw new SeojunAgentError("network_error");
    }

    let responseBody;
    try {
      responseBody = await response.json();
    } catch {
      throw new SeojunAgentError("invalid_response", response.status || 502);
    }

    if (!response.ok) {
      const code =
        isRecord(responseBody) && typeof responseBody.error === "string"
          ? responseBody.error
          : response.status >= 500
            ? "server_error"
            : "request_failed";
      throw new SeojunAgentError(code, response.status);
    }

    return validateSeojunTasksResponse(responseBody);
  }

  return {
    analyzeLibrary() {
      return request("analyze-library", {});
    },
    parseList(titles) {
      if (
        !Array.isArray(titles) ||
        titles.length === 0 ||
        titles.length > 30 ||
        !titles.every(
          (title) =>
            typeof title === "string" &&
            title.trim().length > 0 &&
            title.trim().length <= 160,
        )
      ) {
        throw new SeojunAgentError("invalid_title_list", 400);
      }
      return request("parse-list", {
        titles: titles.map((title) => title.trim()),
      });
    },
    command(command) {
      if (
        typeof command !== "string" ||
        command.trim().length === 0 ||
        command.length > 2_000
      ) {
        throw new SeojunAgentError("invalid_command", 400);
      }
      return request("command", { command: command.trim() });
    },
  };
}

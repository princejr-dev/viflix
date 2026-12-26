import assert from "node:assert/strict";
import test from "node:test";
import {
  createSeojunAgentService,
  SeojunAgentError,
  validateSeojunTasksResponse,
} from "../src/services/seojunAgentCore.js";
import { applyConfirmedViflixTask } from "../src/services/seojunAgentTasks.js";

const reviewImport = {
  type: "import_drama",
  tmdbId: 123,
  query: "Test drama",
  payload: {
    action: "upsertDrama",
    updates: { name: "Test drama", status: "plan_to_watch" },
    skipActivityLog: true,
  },
  status: "needs_review",
  reason: "Confirm the import",
};

function createService({ fetchImpl, getCurrentUser } = {}) {
  return createSeojunAgentService({
    baseUrl: "https://seojun.example/",
    getCurrentUser:
      getCurrentUser ??
      (() => ({
        getIdToken: async () => "test-id-token",
      })),
    fetchImpl:
      fetchImpl ??
      (async () => ({
        ok: true,
        status: 200,
        json: async () => ({ tasks: [] }),
      })),
  });
}

test("sends exact endpoint request contracts and retrieves a fresh Firebase token per call", async () => {
  const calls = [];
  let tokenCount = 0;
  const service = createService({
    getCurrentUser: () => ({
      getIdToken: async () => `token-${++tokenCount}`,
    }),
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return { ok: true, status: 200, json: async () => ({ tasks: [] }) };
    },
  });

  await service.analyzeLibrary();
  await service.parseList([" Drama A ", "Drama B"]);
  await service.command(" Find dramas ");

  assert.deepEqual(
    calls.map(({ url, options }) => ({
      url,
      body: JSON.parse(options.body),
      bodyBytes: new TextEncoder().encode(options.body).byteLength,
      authorization: options.headers.Authorization,
    })),
    [
      {
        url: "https://seojun.example/api/v1/agent/analyze-library",
        body: {},
        bodyBytes: 2,
        authorization: "Bearer token-1",
      },
      {
        url: "https://seojun.example/api/v1/agent/parse-list",
        body: { titles: ["Drama A", "Drama B"] },
        bodyBytes: 32,
        authorization: "Bearer token-2",
      },
      {
        url: "https://seojun.example/api/v1/agent/command",
        body: { command: "Find dramas" },
        bodyBytes: 25,
        authorization: "Bearer token-3",
      },
    ],
  );
  assert.deepEqual(Object.keys(JSON.parse(calls[2].options.body)), ["command"]);
  assert.equal(calls[2].options.body.includes("token-3"), false);
  assert.equal(calls[2].options.body.includes("library"), false);
  assert.equal(tokenCount, 3);
});

test("keeps the maximum command request within the backend byte limit", async () => {
  let sentBody;
  const service = createService({
    fetchImpl: async (_url, options) => {
      sentBody = options.body;
      return { ok: true, status: 200, json: async () => ({ tasks: [] }) };
    },
  });

  await service.command("x".repeat(2_000));
  assert.deepEqual(Object.keys(JSON.parse(sentBody)), ["command"]);
  assert.equal(JSON.parse(sentBody).command.length, 2_000);
  assert.ok(new TextEncoder().encode(sentBody).byteLength <= 16_000);
});

test("rejects commands over the backend character limit before sending a request", async () => {
  let fetchCount = 0;
  const service = createService({
    fetchImpl: async () => {
      fetchCount += 1;
      return { ok: true, status: 200, json: async () => ({ tasks: [] }) };
    },
  });

  assert.throws(() => service.command("x".repeat(2_001)), {
    code: "invalid_command",
  });
  assert.equal(fetchCount, 0);
});

test("surfaces the backend library-size 413 separately from request-size errors", async () => {
  const service = createService({
    fetchImpl: async () => ({
      ok: false,
      status: 413,
      json: async () => ({ error: "library_limit_exceeded" }),
    }),
  });

  await assert.rejects(service.command("Analyze my library"), {
    code: "library_limit_exceeded",
    status: 413,
  });
});

test("maps authentication, permission, server, malformed response, and network failures", async (t) => {
  const cases = [
    { status: 401, body: { error: "unauthorized" }, code: "unauthorized" },
    { status: 403, body: { error: "forbidden" }, code: "forbidden" },
    { status: 500, body: { error: "agent_request_failed" }, code: "agent_request_failed" },
    { status: 200, body: null, code: "invalid_response" },
  ];

  for (const item of cases) {
    await t.test(`HTTP ${item.status} response`, async () => {
      const service = createService({
        fetchImpl: async () => ({
          ok: item.status < 400,
          status: item.status,
          json: async () => item.body,
        }),
      });
      await assert.rejects(service.analyzeLibrary(), (error) => {
        assert.ok(error instanceof SeojunAgentError);
        assert.equal(error.code, item.code);
        return true;
      });
    });
  }

  const offline = createService({
    fetchImpl: async () => {
      throw new TypeError("network details are not surfaced");
    },
  });
  await assert.rejects(offline.analyzeLibrary(), {
    code: "network_error",
  });
});

test("rejects malformed or unsafe task envelopes", () => {
  assert.throws(() => validateSeojunTasksResponse({ tasks: [null] }), {
    code: "invalid_response",
  });
  assert.throws(
    () =>
      validateSeojunTasksResponse({
        tasks: [{
          ...reviewImport,
          payload: {
            ...reviewImport.payload,
            skipActivityLog: false,
            updates: { privateField: "not allowed" },
          },
        }],
      }),
    { code: "invalid_response" },
  );
  assert.deepEqual(validateSeojunTasksResponse({ tasks: [reviewImport] }), [
    reviewImport,
  ]);
});

test("never applies a review task without explicit confirmation and preserves retroactive logging rules", async () => {
  const writes = [];
  const upsertDrama = async (...args) => writes.push(args);

  await assert.rejects(
    applyConfirmedViflixTask(reviewImport, {
      confirmed: false,
      libraryMap: {},
      upsertDrama,
    }),
    { code: "confirmation_required" },
  );
  assert.equal(writes.length, 0);

  await applyConfirmedViflixTask(reviewImport, {
    confirmed: true,
    libraryMap: {},
    upsertDrama,
  });
  assert.equal(writes.length, 1);
  assert.equal(writes[0][2].skipActivityLog, true);
});

test("does not treat an auto_applied response as an executed write", async () => {
  const writes = [];
  const proposedTask = { ...reviewImport, status: "auto_applied" };
  assert.deepEqual(
    validateSeojunTasksResponse({ tasks: [proposedTask] }),
    [proposedTask],
  );

  await assert.rejects(
    applyConfirmedViflixTask(proposedTask, {
      confirmed: false,
      libraryMap: {},
      upsertDrama: async (...args) => writes.push(args),
    }),
    { code: "confirmation_required" },
  );
  assert.equal(writes.length, 0);
});

test("does not turn notification tasks into Firestore writes", async () => {
  const upsertDrama = async () => {
    assert.fail("notify tasks must never write the library");
  };
  await assert.rejects(
    applyConfirmedViflixTask(
      {
        ...reviewImport,
        type: "resume_nudge",
        payload: { action: "notify", updates: {}, skipActivityLog: false },
      },
      { confirmed: true, libraryMap: {}, upsertDrama },
    ),
    { code: "task_not_applicable" },
  );
});

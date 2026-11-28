import assert from "node:assert/strict";
import test from "node:test";
import { readBoundedBody } from "./bounded-body.mjs";
import { isAllowedBackendRoute } from "./proxy-routes.mjs";

const workspaceId = "8f458a31-4f5c-4c8f-babe-945a30519c3a";
const investigationId = "1b263681-a03e-4e86-a344-d5a5ed78f0e2";
const evidenceId = "7333a08d-a76a-4a81-87e0-875bf1970875";
const documentId = "58ce17e2-a8db-4b2f-9006-fad1128c719c";
const testCaseId = "7f7675da-171c-45b0-a8a0-a9428c63cbe1";

test("proxy accepts supported workspace and evidence API methods", () => {
  assert.equal(isAllowedBackendRoute(["workspaces"], "GET"), true);
  assert.equal(isAllowedBackendRoute(["workspaces"], "POST"), true);
  assert.equal(
    isAllowedBackendRoute(["workspaces", workspaceId, "members"], "GET"),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "analytics", "summary"],
      "GET"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "investigations", "search"],
      "GET"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "knowledge", "documents"],
      "POST"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      [
        "workspaces",
        workspaceId,
        "investigations",
        investigationId,
        "test-cases",
      ],
      "GET"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      [
        "workspaces",
        workspaceId,
        "investigations",
        investigationId,
        "test-cases",
        testCaseId,
        "verifications",
      ],
      "POST"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      [
        "workspaces",
        workspaceId,
        "knowledge",
        "documents",
        documentId,
      ],
      "DELETE"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "knowledge", "search"],
      "POST"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      [
        "workspaces",
        workspaceId,
        "investigations",
        investigationId,
        "evidence",
        evidenceId,
      ],
      "PATCH"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "investigations", investigationId, "analyze"],
      "POST"
    ),
    true
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "investigations", investigationId, "analyses"],
      "GET"
    ),
    true
  );
});

test("proxy rejects unrelated resources, malformed IDs, and unsupported methods", () => {
  assert.equal(isAllowedBackendRoute(["auth", "login"], "POST"), false);
  assert.equal(isAllowedBackendRoute(["workspaces", "not-a-uuid"], "GET"), false);
  assert.equal(
    isAllowedBackendRoute(["workspaces", workspaceId, "members"], "DELETE"),
    false
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "analytics", "summary"],
      "POST"
    ),
    false
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "knowledge", "documents", "not-a-uuid"],
      "DELETE"
    ),
    false
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "investigations", investigationId, "analyze"],
      "GET"
    ),
    false
  );
  assert.equal(
    isAllowedBackendRoute(
      ["workspaces", workspaceId, "investigations", investigationId, "analyses"],
      "POST"
    ),
    false
  );
  assert.equal(
    isAllowedBackendRoute(
      [
        "workspaces",
        workspaceId,
        "investigations",
        investigationId,
        "evidence",
        evidenceId,
        "unexpected",
      ],
      "GET"
    ),
    false
  );
});

test("proxy request-body reader enforces its limit while streaming", async () => {
  const allowed = await readBoundedBody(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2]));
        controller.enqueue(new Uint8Array([3]));
        controller.close();
      },
    }),
    3
  );
  assert.deepEqual([...new Uint8Array(allowed)], [1, 2, 3]);

  const oversized = await readBoundedBody(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2]));
        controller.enqueue(new Uint8Array([3, 4]));
      },
    }),
    3
  );
  assert.equal(oversized, null);
});

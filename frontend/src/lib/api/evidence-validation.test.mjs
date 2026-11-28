import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_EVIDENCE_CONTENT_BYTES,
  MAX_EVIDENCE_METADATA_BYTES,
  parseEvidenceMetadata,
  utf8ByteLength,
  validateEvidenceContent,
} from "./evidence-validation.mjs";

test("metadata must be valid JSON objects within the API byte limit", () => {
  assert.deepEqual(parseEvidenceMetadata(""), {});
  assert.deepEqual(parseEvidenceMetadata('{"service":"api"}'), {
    service: "api",
  });
  assert.throws(() => parseEvidenceMetadata("{invalid"), /valid JSON/);
  assert.throws(() => parseEvidenceMetadata("[]"), /JSON object/);

  const oversized = JSON.stringify({ value: "x".repeat(MAX_EVIDENCE_METADATA_BYTES) });
  assert.ok(utf8ByteLength(oversized) > MAX_EVIDENCE_METADATA_BYTES);
  assert.throws(() => parseEvidenceMetadata(oversized), /UTF-8 bytes/);
});

test("evidence content size is measured in UTF-8 bytes", () => {
  const atLimit = "🙂".repeat(MAX_EVIDENCE_CONTENT_BYTES / 4);
  assert.equal(utf8ByteLength(atLimit), MAX_EVIDENCE_CONTENT_BYTES);
  assert.doesNotThrow(() => validateEvidenceContent(atLimit));
  assert.throws(
    () => validateEvidenceContent(`${atLimit}🙂`),
    /UTF-8 bytes/
  );
});

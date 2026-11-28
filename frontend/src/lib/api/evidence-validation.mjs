export const MAX_EVIDENCE_CONTENT_BYTES = 1_000_000;
export const MAX_EVIDENCE_METADATA_BYTES = 65_536;

export function utf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

export function validateEvidenceContent(value) {
  if (utf8ByteLength(value) > MAX_EVIDENCE_CONTENT_BYTES) {
    throw new Error(
      `Evidence content must not exceed ${MAX_EVIDENCE_CONTENT_BYTES} UTF-8 bytes.`
    );
  }
}

export function parseEvidenceMetadata(value) {
  if (!value.trim()) return {};

  let metadata;
  try {
    metadata = JSON.parse(value);
  } catch {
    throw new Error("Metadata must be valid JSON.");
  }

  if (
    metadata === null ||
    typeof metadata !== "object" ||
    Array.isArray(metadata)
  ) {
    throw new Error("Metadata must be a JSON object.");
  }

  if (utf8ByteLength(JSON.stringify(metadata)) > MAX_EVIDENCE_METADATA_BYTES) {
    throw new Error(
      `Metadata must not exceed ${MAX_EVIDENCE_METADATA_BYTES} UTF-8 bytes.`
    );
  }

  return metadata;
}

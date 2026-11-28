const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isAllowedBackendRoute(path, method) {
  if (!Array.isArray(path) || path[0] !== "workspaces") return false;
  if (path.length === 1) return ["GET", "POST"].includes(method);
  if (!UUID_PATTERN.test(path[1])) return false;
  if (path.length === 2) return ["GET", "PATCH"].includes(method);
  if (
    path.length === 4 &&
    path[2] === "analytics" &&
    path[3] === "summary"
  ) {
    return method === "GET";
  }
  if (path.length === 3 && path[2] === "members") {
    return method === "GET";
  }
  if (
    path.length === 4 &&
    path[2] === "investigations" &&
    path[3] === "search"
  ) {
    return method === "GET";
  }
  if (
    path.length === 4 &&
    path[2] === "knowledge" &&
    path[3] === "documents"
  ) {
    return ["GET", "POST"].includes(method);
  }
  if (
    path.length === 4 &&
    path[2] === "knowledge" &&
    path[3] === "search"
  ) {
    return method === "POST";
  }
  if (
    path.length === 5 &&
    path[2] === "knowledge" &&
    path[3] === "documents" &&
    UUID_PATTERN.test(path[4])
  ) {
    return ["GET", "DELETE"].includes(method);
  }
  if (path.length === 3 && path[2] === "investigations") {
    return ["GET", "POST"].includes(method);
  }
  if (
    path.length === 4 &&
    path[2] === "investigations" &&
    UUID_PATTERN.test(path[3])
  ) {
    return ["GET", "PATCH", "DELETE"].includes(method);
  }
  if (
    path.length === 5 &&
    path[2] === "investigations" &&
    UUID_PATTERN.test(path[3]) &&
    path[4] === "test-cases"
  ) {
    return method === "GET";
  }
  if (
    path.length === 7 &&
    path[2] === "investigations" &&
    UUID_PATTERN.test(path[3]) &&
    path[4] === "test-cases" &&
    UUID_PATTERN.test(path[5]) &&
    path[6] === "verifications"
  ) {
    return ["GET", "POST"].includes(method);
  }
  if (
    path.length === 5 &&
    path[2] === "investigations" &&
    UUID_PATTERN.test(path[3]) &&
    path[4] === "analyze"
  ) {
    return method === "POST";
  }
  if (
    path.length === 5 &&
    path[2] === "investigations" &&
    UUID_PATTERN.test(path[3]) &&
    path[4] === "analyses"
  ) {
    return method === "GET";
  }
  if (
    path.length === 5 &&
    path[2] === "investigations" &&
    UUID_PATTERN.test(path[3]) &&
    path[4] === "evidence"
  ) {
    return ["GET", "POST"].includes(method);
  }
  return (
    path.length === 6 &&
    path[2] === "investigations" &&
    UUID_PATTERN.test(path[3]) &&
    path[4] === "evidence" &&
    UUID_PATTERN.test(path[5]) &&
    ["GET", "PATCH", "DELETE"].includes(method)
  );
}

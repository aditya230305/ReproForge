import type {
  AnalysisRun,
  AnalysisTestCaseRecord,
  Evidence,
  EvidenceCreate,
  EvidenceUpdate,
  Investigation,
  InvestigationCreate,
  InvestigationFilters,
  InvestigationSearchPage,
  InvestigationUpdate,
  KnowledgeDocument,
  KnowledgeSearchResult,
  User,
  Workspace,
  WorkspaceAnalyticsSummary,
  WorkspaceMember,
  TestCaseVerification,
} from "./types";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "The request could not be completed.";
  }

  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) =>
        item && typeof item === "object" && "msg" in item
          ? String(item.msg)
          : null
      )
      .filter((message): message is string => message !== null);
    if (messages.length > 0) {
      return messages.join("; ");
    }
  }

  return "The request could not be completed.";
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let response: Response;
  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  try {
    response = await fetch(path, {
      ...options,
      cache: "no-store",
      credentials: "same-origin",
      headers,
    });
  } catch {
    throw new ApiError("The application server could not be reached.", 0);
  }

  const text = await response.text();
  let payload: unknown;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new ApiError("The server returned an invalid response.", response.status);
    }
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      path.startsWith("/api/backend/") &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(new Event("reproforge:unauthorized"));
    }
    throw new ApiError(getErrorMessage(payload), response.status);
  }

  return payload as T;
}

function workspacePath(workspaceId: string): string {
  return `/api/backend/workspaces/${encodeURIComponent(workspaceId)}`;
}

function investigationPath(
  workspaceId: string,
  investigationId?: string
): string {
  const base = `${workspacePath(workspaceId)}/investigations`;
  return investigationId
    ? `${base}/${encodeURIComponent(investigationId)}`
    : base;
}

function evidencePath(
  workspaceId: string,
  investigationId: string,
  evidenceId?: string
): string {
  const base = `${investigationPath(workspaceId, investigationId)}/evidence`;
  return evidenceId ? `${base}/${encodeURIComponent(evidenceId)}` : base;
}

function knowledgePath(workspaceId: string): string {
  return `${workspacePath(workspaceId)}/knowledge`;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ user: User }>("/api/session/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    register: (full_name: string, email: string, password: string) =>
      request<User>("/api/session/register", {
        method: "POST",
        body: JSON.stringify({ full_name, email, password }),
      }),
    me: () => request<User>("/api/session/me"),
    logout: () =>
      request<{ message: string }>("/api/session/logout", {
        method: "POST",
      }),
  },
  workspaces: {
    list: () => request<Workspace[]>("/api/backend/workspaces"),
    get: (workspaceId: string) =>
      request<Workspace>(workspacePath(workspaceId)),
    members: (workspaceId: string) =>
      request<WorkspaceMember[]>(
        `${workspacePath(workspaceId)}/members`
      ),
    create: (name: string) =>
      request<Workspace>("/api/backend/workspaces", {
        method: "POST",
        body: JSON.stringify({ name }),
      }),
    update: (workspaceId: string, name: string) =>
      request<Workspace>(workspacePath(workspaceId), {
        method: "PATCH",
        body: JSON.stringify({ name }),
      }),
  },
  investigations: {
    list: (workspaceId: string, filters: InvestigationFilters = {}) => {
      const query = new URLSearchParams();
      if (filters.limit !== undefined) query.set("limit", String(filters.limit));
      if (filters.offset !== undefined) query.set("offset", String(filters.offset));
      if (filters.status) query.set("status", filters.status);
      if (filters.severity) query.set("severity", filters.severity);
      const suffix = query.size ? `?${query.toString()}` : "";
      return request<Investigation[]>(
        `${investigationPath(workspaceId)}${suffix}`
      );
    },
    search: (workspaceId: string, filters: InvestigationFilters = {}) => {
      const query = new URLSearchParams();
      if (filters.limit !== undefined) query.set("limit", String(filters.limit));
      if (filters.offset !== undefined) query.set("offset", String(filters.offset));
      if (filters.status) query.set("status", filters.status);
      if (filters.severity) query.set("severity", filters.severity);
      if (filters.search?.trim()) query.set("search", filters.search.trim());
      if (filters.created_after) query.set("created_after", filters.created_after);
      if (filters.created_before) query.set("created_before", filters.created_before);
      const suffix = query.size ? `?${query.toString()}` : "";
      return request<InvestigationSearchPage>(
        `${investigationPath(workspaceId)}/search${suffix}`
      );
    },
    get: (workspaceId: string, investigationId: string) =>
      request<Investigation>(
        investigationPath(workspaceId, investigationId)
      ),
    create: (workspaceId: string, payload: InvestigationCreate) =>
      request<Investigation>(investigationPath(workspaceId), {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (
      workspaceId: string,
      investigationId: string,
      payload: InvestigationUpdate
    ) =>
      request<Investigation>(
        investigationPath(workspaceId, investigationId),
        { method: "PATCH", body: JSON.stringify(payload) }
      ),
    delete: (workspaceId: string, investigationId: string) =>
      request<void>(investigationPath(workspaceId, investigationId), {
        method: "DELETE",
      }),
    analyze: (workspaceId: string, investigationId: string) =>
      request<AnalysisRun>(
        `${investigationPath(workspaceId, investigationId)}/analyze`,
        { method: "POST" }
      ),
    listAnalyses: (
      workspaceId: string,
      investigationId: string,
      filters: { limit?: number; offset?: number } = {}
    ) => {
      const query = new URLSearchParams();
      if (filters.limit !== undefined) query.set("limit", String(filters.limit));
      if (filters.offset !== undefined) query.set("offset", String(filters.offset));
      const suffix = query.size ? `?${query.toString()}` : "";
      return request<AnalysisRun[]>(
        `${investigationPath(workspaceId, investigationId)}/analyses${suffix}`
      );
    },
    listTestCases: (
      workspaceId: string,
      investigationId: string,
      filters: { limit?: number; offset?: number } = {}
    ) => {
      const query = new URLSearchParams();
      if (filters.limit !== undefined) query.set("limit", String(filters.limit));
      if (filters.offset !== undefined) query.set("offset", String(filters.offset));
      const suffix = query.size ? `?${query.toString()}` : "";
      return request<AnalysisTestCaseRecord[]>(
        `${investigationPath(workspaceId, investigationId)}/test-cases${suffix}`
      );
    },
    listTestCaseVerifications: (
      workspaceId: string,
      investigationId: string,
      testCaseId: string,
      filters: { limit?: number; offset?: number } = {}
    ) => {
      const query = new URLSearchParams();
      if (filters.limit !== undefined) query.set("limit", String(filters.limit));
      if (filters.offset !== undefined) query.set("offset", String(filters.offset));
      const suffix = query.size ? `?${query.toString()}` : "";
      return request<{
        items: TestCaseVerification[];
        limit: number;
        offset: number;
      }>(
        `${investigationPath(workspaceId, investigationId)}/test-cases/${encodeURIComponent(testCaseId)}/verifications${suffix}`
      );
    },
    recordTestCaseVerification: (
      workspaceId: string,
      investigationId: string,
      testCaseId: string,
      payload: {
        status: TestCaseVerification["status"];
        notes?: string | null;
        environment_summary?: string | null;
      }
    ) =>
      request<TestCaseVerification>(
        `${investigationPath(workspaceId, investigationId)}/test-cases/${encodeURIComponent(testCaseId)}/verifications`,
        { method: "POST", body: JSON.stringify(payload) }
      ),
  },
  evidence: {
    list: (workspaceId: string, investigationId: string) =>
      request<Evidence[]>(evidencePath(workspaceId, investigationId)),
    create: (
      workspaceId: string,
      investigationId: string,
      payload: EvidenceCreate
    ) =>
      request<Evidence>(evidencePath(workspaceId, investigationId), {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (
      workspaceId: string,
      investigationId: string,
      evidenceId: string,
      payload: EvidenceUpdate
    ) =>
      request<Evidence>(
        evidencePath(workspaceId, investigationId, evidenceId),
        { method: "PATCH", body: JSON.stringify(payload) }
      ),
    delete: (
      workspaceId: string,
      investigationId: string,
      evidenceId: string
    ) =>
      request<void>(
        evidencePath(workspaceId, investigationId, evidenceId),
        { method: "DELETE" }
      ),
  },
  knowledge: {
      list: (workspaceId: string, limit = 100, offset = 0) => {
        const query = new URLSearchParams({
          limit: String(limit),
          offset: String(offset),
        });
        return request<{
          items: KnowledgeDocument[];
          limit: number;
          offset: number;
        }>(`${knowledgePath(workspaceId)}/documents?${query.toString()}`);
      },
      upload: (workspaceId: string, file: File) => {
        const formData = new FormData();
        formData.append("file", file);
        return request<KnowledgeDocument>(
          `${knowledgePath(workspaceId)}/documents`,
          { method: "POST", body: formData }
        );
      },
      delete: (workspaceId: string, documentId: string) =>
        request<void>(
          `${knowledgePath(workspaceId)}/documents/${encodeURIComponent(documentId)}`,
          { method: "DELETE" }
        ),
      search: (
        workspaceId: string,
        query: string,
        topK = 5
      ) =>
        request<{ results: KnowledgeSearchResult[]; query: string }>(
          `${knowledgePath(workspaceId)}/search`,
          {
            method: "POST",
            body: JSON.stringify({ query, top_k: topK }),
          }
        ),
  },
  analytics: {
        summary: (workspaceId: string) =>
          request<WorkspaceAnalyticsSummary>(
            `${workspacePath(workspaceId)}/analytics/summary`
          ),
  },
};

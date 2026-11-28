export type InvestigationStatus =
  | "open"
  | "investigating"
  | "hypothesized"
  | "resolved"
  | "closed";

export type InvestigationSeverity = "low" | "medium" | "high" | "critical";

export type EvidenceType =
  | "stack_trace"
  | "log"
  | "code_snippet"
  | "api_request"
  | "api_response"
  | "documentation"
  | "error_message"
  | "other";

export interface User {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
}

export interface Investigation {
  id: string;
  workspace_id: string;
  created_by_user_id: string;
  title: string;
  description: string | null;
  status: InvestigationStatus;
  severity: InvestigationSeverity;
  error_category: string | null;
  created_at: string;
  updated_at: string;
}

export interface Evidence {
  id: string;
  investigation_id: string;
  evidence_type: EvidenceType;
  title: string | null;
  content: string | null;
  source: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface InvestigationFilters {
  limit?: number;
  offset?: number;
  status?: InvestigationStatus;
  severity?: InvestigationSeverity;
  search?: string;
  created_after?: string;
  created_before?: string;
}

export interface InvestigationSearchPage {
  items: Investigation[];
  total: number;
  limit: number;
  offset: number;
}

export interface WorkspaceAnalyticsSummary {
  workspace_id: string;
  total_investigations: number;
  active_investigations: number;
  resolved_investigations: number;
  critical_investigations: number;
  by_status: Record<InvestigationStatus, number>;
  by_severity: Record<InvestigationSeverity, number>;
  by_error_category: Record<string, number>;
}

export interface InvestigationCreate {
  title: string;
  description?: string | null;
  severity: InvestigationSeverity;
}

export interface InvestigationUpdate {
  title?: string;
  description?: string | null;
  severity?: InvestigationSeverity;
  status?: InvestigationStatus;
}

export interface EvidenceCreate {
  evidence_type: EvidenceType;
  title?: string | null;
  content?: string | null;
  source?: string | null;
  metadata?: Record<string, unknown>;
}

export interface EvidenceUpdate {
  title?: string | null;
  content?: string | null;
  source?: string | null;
  metadata?: Record<string, unknown>;
}

export type AnalysisConfidence = "low" | "medium" | "high";

export interface AnalysisResult {
  executive_summary: {
    observed_problem: string;
    impact: string;
  };
  observed_facts: Array<{
    fact: string;
    evidence_ids: string[];
    reasoning: string;
  }>;
  root_cause_hypotheses: Array<{
    hypothesis_id: string;
    title: string;
    explanation: string;
    supporting_evidence_ids: string[];
    contradicting_evidence_ids: string[];
    supporting_knowledge_ids: string[];
    contradicting_or_missing_evidence: string[];
    confidence: AnalysisConfidence;
    reasoning: string;
  }>;
  debugging_steps: Array<{
    step: string;
    expected_to_verify: string;
    additional_information_needed: string[];
    evidence_ids: string[];
  }>;
  suggested_fixes: Array<{
    hypothesis_id: string;
    fix: string;
    why_it_may_help: string;
    risks_or_side_effects: string[];
    risk_level: "low" | "medium" | "high";
    verification_steps: string[];
    suggested_regression_tests: string[];
  }>;
  reproduction_guidance: {
    preconditions: string[];
    available_inputs: string[];
    steps: string[];
    expected_behavior: string;
    observed_behavior: string;
    missing_details: string[];
    environment_requirements: string[];
    required_dependencies: string[];
    setup_instructions: string[];
    input_data: string[];
    verification_criteria: string[];
  };
  missing_information: {
    additional_logs: string[];
    relevant_code_sections: string[];
    environment_details: string[];
    versions_and_dependencies: string[];
    other_details: string[];
  };
  overall_assessment: {
    confidence: AnalysisConfidence;
    evidence_sufficiency: "insufficient" | "partial" | "sufficient";
    limitations: string[];
  };
  technical_context: {
    error_category: string | null;
    error_type: string | null;
    programming_language: string | null;
    framework: string | null;
    runtime_environment: string | null;
    relevant_dependencies: string[];
    error_location: string | null;
    triggering_conditions: string[];
    evidence_ids: string[];
  };
  follow_up_questions: string[];
  generated_test_cases: Array<{
    test_id: string;
    title: string;
    language: "python" | "javascript" | "typescript" | "http";
    purpose: string;
    preconditions: string[];
    input_data: string;
    expected_result: string;
    test_code: string | null;
    hypothesis_id: string | null;
    evidence_ids: string[];
  }>;
  knowledge_references: Array<{
    chunk_id: string;
    relevance: string;
  }>;
}

export interface KnowledgeSource {
  chunk_id: string;
  document_id: string;
  filename: string;
  excerpt: string;
  similarity: number;
  position: number;
}

export interface AnalysisRun {
  id: string;
  investigation_id: string;
  status: "running" | "completed" | "failed";
  provider: string;
  model: string;
  evidence_ids: string[];
  result: AnalysisResult | null;
  error_code: string | null;
  error_message: string | null;
  knowledge_retrieval_status:
    | "not_attempted"
    | "no_sources"
    | "no_matches"
    | "retrieved"
    | "unavailable";
  knowledge_sources: KnowledgeSource[];
  created_at: string;
}

export interface KnowledgeDocument {
  id: string;
  workspace_id: string;
  original_filename: string;
  content_type: string;
  file_size: number;
  extracted_characters: number;
  chunk_count: number;
  status: "processing" | "ready" | "failed";
  failure_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeSearchResult {
  chunk_id: string;
  document_id: string;
  filename: string;
  content: string;
  similarity: number;
  position: number;
}

export interface AnalysisTestCaseRecord {
  id: string;
  analysis_run_id: string;
  test_id: string;
  title: string;
  language: "python" | "javascript" | "typescript" | "http";
  purpose: string;
  preconditions: string[];
  input_data: string;
  expected_result: string;
  test_code: string | null;
  hypothesis_id: string | null;
  evidence_ids: string[];
  created_at: string;
}

export interface TestCaseVerification {
  id: string;
  test_case_id: string;
  verified_by_user_id: string | null;
  status: "passed" | "failed" | "blocked" | "not_run";
  notes: string | null;
  environment_summary: string | null;
  created_at: string;
}

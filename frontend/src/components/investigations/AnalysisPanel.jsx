"use client";

import React from "react";
import { AlertCircle, BrainCircuit, Play } from "lucide-react";
import { formatDate } from "@/lib/utils";

function ItemList({ items }) {
  if (!items.length) {
    return <p className="text-xs text-slate-500">No items were returned.</p>;
  }

  return (
    <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-300">
      {items.map((item, index) => (
        <li key={`${index}-${item}`}>{item}</li>
      ))}
    </ul>
  );
}

function EvidenceReferences({ ids }) {
  if (!ids.length) return null;

  return (
    <div className="mt-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
        Evidence references
      </p>
      <ul className="mt-1 space-y-0.5">
        {ids.map((id) => (
          <li key={id} className="break-all font-mono text-[10px] text-indigo-300">
            {id}
          </li>
        ))}
      </ul>
    </div>
  );
}

function KnowledgeReferences({ ids, sources }) {
  if (!ids.length) return null;
  const sourceById = new Map(
    sources.map((source) => [source.chunk_id, source])
  );

  return (
    <div className="mt-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
        Workspace knowledge references
      </p>
      <ul className="mt-1 space-y-1">
        {ids.map((id) => {
          const source = sourceById.get(id);
          return (
            <li key={id} className="break-all text-[10px] text-indigo-300">
              {source ? `${source.filename} · chunk ${source.position + 1}` : id}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AnalysisReport({ result, knowledgeSources }) {
  const hypothesisTitles = new Map(
    result.root_cause_hypotheses.map((hypothesis) => [
      hypothesis.hypothesis_id,
      hypothesis.title,
    ])
  );

  return (
    <div className="space-y-5 border-t border-[#1e2235] pt-4">
      <section>
        <h3 className="text-xs font-semibold text-white">Executive summary</h3>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          {result.executive_summary.observed_problem}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          <span className="font-medium text-slate-300">Impact: </span>
          {result.executive_summary.impact}
        </p>
      </section>

      <section>
        <h3 className="text-xs font-semibold text-white">Observed facts</h3>
        {result.observed_facts.length ? (
          <ul className="mt-2 space-y-3">
            {result.observed_facts.map((fact, index) => (
              <li
                key={`${fact.fact}-${index}`}
                className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3"
              >
                <p className="text-xs leading-relaxed text-slate-200">{fact.fact}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  {fact.reasoning}
                </p>
                <EvidenceReferences ids={fact.evidence_ids} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            No observed facts could be established from the supplied evidence.
          </p>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold text-white">Root-cause hypotheses</h3>
        {result.root_cause_hypotheses.length ? (
          <div className="mt-2 space-y-3">
            {result.root_cause_hypotheses.map((hypothesis) => (
              <article
                key={hypothesis.hypothesis_id}
                className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-medium text-amber-100">
                    {hypothesis.hypothesis_id}: {hypothesis.title}
                  </h4>
                  <span className="rounded-full border border-amber-500/20 px-2 py-0.5 text-[10px] capitalize text-amber-200">
                    {hypothesis.confidence} confidence
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {hypothesis.explanation}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {hypothesis.reasoning}
                </p>
                <EvidenceReferences ids={hypothesis.supporting_evidence_ids} />
                <KnowledgeReferences
                  ids={hypothesis.supporting_knowledge_ids}
                  sources={knowledgeSources}
                />
                <div className="mt-3">
                  <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                    Contradicting or missing evidence
                  </p>
                  <ItemList items={hypothesis.contradicting_or_missing_evidence} />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            No root-cause hypotheses were returned; the evidence may be insufficient.
          </p>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold text-white">Suggested debugging steps</h3>
        {result.debugging_steps.length ? (
          <ol className="mt-2 list-decimal space-y-3 pl-5">
            {result.debugging_steps.map((step, index) => (
              <li key={`${step.step}-${index}`} className="text-xs text-slate-300">
                <p className="leading-relaxed">{step.step}</p>
                <p className="mt-1 leading-relaxed text-slate-400">
                  Expected to verify: {step.expected_to_verify}
                </p>
                <EvidenceReferences ids={step.evidence_ids} />
                <div className="mt-2">
                  <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                    Additional information needed
                  </p>
                  <ItemList items={step.additional_information_needed} />
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            No debugging steps were returned.
          </p>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold text-white">
          Suggested fixes <span className="font-normal text-slate-500">· not tested</span>
        </h3>
        {result.suggested_fixes.length ? (
          <ul className="mt-2 space-y-3">
            {result.suggested_fixes.map((fix, index) => (
              <li
                key={`${fix.hypothesis_id}-${index}`}
                className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3"
              >
                <p className="text-[10px] uppercase tracking-wide text-indigo-300">
                  Related hypothesis:{" "}
                  {hypothesisTitles.get(fix.hypothesis_id) || fix.hypothesis_id}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wide text-amber-200">
                  Suggested risk level: {fix.risk_level}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  {fix.fix}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Why it may help: {fix.why_it_may_help}
                </p>
                <div className="mt-2">
                  <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                    Risks or side effects
                  </p>
                  <ItemList items={fix.risks_or_side_effects} />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                      Verification steps · not run
                    </p>
                    <ItemList items={fix.verification_steps} />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                      Suggested regression tests · not run
                    </p>
                    <ItemList items={fix.suggested_regression_tests} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            No fixes were suggested.
          </p>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold text-white">Reproduction guidance</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {[
            ["Environment requirements", result.reproduction_guidance.environment_requirements],
            ["Required dependencies", result.reproduction_guidance.required_dependencies],
            ["Setup instructions", result.reproduction_guidance.setup_instructions],
            ["Preconditions", result.reproduction_guidance.preconditions],
            ["Available inputs", result.reproduction_guidance.available_inputs],
            ["Steps", result.reproduction_guidance.steps],
            ["Input data", result.reproduction_guidance.input_data],
            ["Missing reproduction details", result.reproduction_guidance.missing_details],
            ["Verification criteria · not run", result.reproduction_guidance.verification_criteria],
          ].map(([title, items]) => (
            <div
              key={title}
              className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3"
            >
              <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {title}
              </h4>
              <ItemList items={items} />
            </div>
          ))}
          <div className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3">
            <h4 className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              Expected behavior
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {result.reproduction_guidance.expected_behavior}
            </p>
          </div>
          <div className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3">
            <h4 className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              Observed behavior
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {result.reproduction_guidance.observed_behavior}
            </p>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-xs font-semibold text-white">Technical context</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {[
            ["Error category", result.technical_context.error_category],
            ["Error type", result.technical_context.error_type],
            ["Language", result.technical_context.programming_language],
            ["Framework", result.technical_context.framework],
            ["Runtime environment", result.technical_context.runtime_environment],
            ["Error location", result.technical_context.error_location],
          ]
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3"
              >
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="mt-1 break-words text-xs text-slate-300">{value}</p>
              </div>
            ))}
          <div className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3">
            <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
              Relevant dependencies
            </p>
            <ItemList items={result.technical_context.relevant_dependencies} />
          </div>
          <div className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3">
            <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
              Triggering conditions
            </p>
            <ItemList items={result.technical_context.triggering_conditions} />
          </div>
        </div>
        <EvidenceReferences ids={result.technical_context.evidence_ids} />
      </section>

      <section>
        <h3 className="text-xs font-semibold text-white">Missing information</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {[
            ["Additional logs", result.missing_information.additional_logs],
            ["Relevant code sections", result.missing_information.relevant_code_sections],
            ["Environment details", result.missing_information.environment_details],
            ["Versions and dependencies", result.missing_information.versions_and_dependencies],
            ["Other details", result.missing_information.other_details],
          ].map(([title, items]) => (
            <div
              key={title}
              className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3"
            >
              <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {title}
              </h4>
              <ItemList items={items} />
            </div>
          ))}
        </div>
      </section>

      {result.follow_up_questions.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold text-white">
            Follow-up questions
          </h3>
          <div className="mt-2">
            <ItemList items={result.follow_up_questions} />
          </div>
        </section>
      )}

      {result.generated_test_cases.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold text-white">
            Suggested test cases{" "}
            <span className="font-normal text-slate-500">· not executed</span>
          </h3>
          <ul className="mt-2 space-y-3">
            {result.generated_test_cases.map((testCase) => (
              <li
                key={testCase.test_id}
                className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-medium text-slate-200">
                    {testCase.title}
                  </h4>
                  <span className="rounded-full border border-[#252b42] px-2 py-0.5 text-[10px] uppercase text-slate-400">
                    {testCase.language}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {testCase.purpose}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Expected: {testCase.expected_result}
                </p>
                <EvidenceReferences ids={testCase.evidence_ids} />
                {testCase.test_code && (
                  <pre className="mt-3 max-h-80 overflow-auto rounded-lg border border-[#252b42] bg-[#05060a] p-3 text-[11px] leading-relaxed text-slate-300">
                    <code>{testCase.test_code}</code>
                  </pre>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="text-xs font-semibold text-white">Overall assessment</h3>
        <div className="mt-2 rounded-xl border border-[#1e2235] bg-[#080a11] p-3">
          <p className="text-xs text-slate-300">
            Confidence:{" "}
            <span className="capitalize text-indigo-200">
              {result.overall_assessment.confidence}
            </span>
            {" · "}Evidence sufficiency:{" "}
            <span className="capitalize text-indigo-200">
              {result.overall_assessment.evidence_sufficiency}
            </span>
          </p>
          <div className="mt-3">
            <ItemList items={result.overall_assessment.limitations} />
          </div>
        </div>
      </section>

      {result.knowledge_references.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold text-white">
            Workspace knowledge citations
          </h3>
          <ul className="mt-2 space-y-2">
            {result.knowledge_references.map((reference) => {
              const source = knowledgeSources.find(
                (item) => item.chunk_id === reference.chunk_id
              );
              return (
                <li
                  key={reference.chunk_id}
                  className="rounded-xl border border-[#1e2235] bg-[#080a11] p-3"
                >
                  <p className="text-xs text-indigo-200">
                    {source
                      ? `${source.filename} · chunk ${source.position + 1}`
                      : reference.chunk_id}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {reference.relevance}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

export function AnalysisPanel({
  runs,
  loading,
  historyError,
  actionError,
  submitting,
  onAnalyze,
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-[#1e2235] bg-[#0c0d15] p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <BrainCircuit className="h-4 w-4 text-indigo-400" />
            Evidence-grounded analysis
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Gemini analyzes this investigation and its evidence. Retrieved
            workspace documents are reference material, not proof of runtime
            behavior. Results are not verified diagnoses.
          </p>
        </div>
        <button
          type="button"
          onClick={onAnalyze}
          disabled={submitting || loading}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {submitting ? "Analyzing…" : "Analyze Investigation"}
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}
      {historyError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Analysis history could not be loaded: {historyError}</span>
        </div>
      )}

      {loading ? (
        <p className="py-4 text-center text-xs text-slate-400">
          Loading saved analysis history…
        </p>
      ) : runs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#252b42] p-5 text-center text-xs leading-relaxed text-slate-400">
          No saved analysis yet. Add usable text evidence and configure
          <code className="mx-1 text-indigo-300">GEMINI_API_KEY</code>
          on the backend to analyze this investigation.
        </p>
      ) : (
        <div className="space-y-3">
          {runs.map((run, index) => (
            <details
              key={run.id}
              open={index === 0 && run.status === "completed"}
              className="rounded-xl border border-[#1e2235] bg-[#10121d] p-4"
            >
              <summary className="cursor-pointer list-none">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-medium text-slate-200">
                      Analysis run · {formatDate(run.created_at)}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {run.provider} · {run.model} · {run.evidence_ids.length} evidence
                      record{run.evidence_ids.length === 1 ? "" : "s"}
                      {run.knowledge_retrieval_status !== "not_attempted" &&
                        ` · knowledge ${run.knowledge_retrieval_status.replaceAll("_", " ")}`}
                    </p>
                  </div>
                  <span
                    className={`w-fit rounded-full border px-2 py-0.5 text-[10px] capitalize ${
                      run.status === "completed"
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                        : run.status === "failed"
                          ? "border-rose-500/20 bg-rose-500/10 text-rose-300"
                          : "border-amber-500/20 bg-amber-500/10 text-amber-200"
                    }`}
                  >
                    {run.status}
                  </span>
                </div>
              </summary>
              {run.status === "failed" && run.error_message && (
                <p className="mt-3 rounded-lg bg-rose-950/20 p-3 text-xs text-rose-200">
                  {run.error_message}
                </p>
              )}
              {run.status === "running" && (
                <p className="mt-3 text-xs text-amber-200">
                  This analysis is still running. No progress estimate is available.
                </p>
              )}
              {run.result && (
                <AnalysisReport
                  result={run.result}
                  knowledgeSources={run.knowledge_sources}
                />
              )}
              {run.status === "completed" && !run.result && (
                <p className="mt-3 text-xs text-rose-200">
                  The saved run has no valid analysis result.
                </p>
              )}
            </details>
          ))}
        </div>
      )}
    </section>
  );
}

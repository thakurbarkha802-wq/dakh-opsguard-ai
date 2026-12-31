import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpenCheck,
  CheckCircle2,
  Cpu,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AnalyzeTicketPayload, apiClient, ModelInfoPayload } from '../api/client';
import { useOpsGuard } from '../context/OpsGuardContext';
import { DemoBadge } from '../components/Badges';

export function AiIntelligencePage() {
  const { tickets, updateTicketStatus } = useOpsGuard();
  const [selectedId, setSelectedId] = useState<string>(tickets[0]?.id ?? 'OPS-4821');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<AnalyzeTicketPayload | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfoPayload | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedTicket = tickets.find((t) => t.id === selectedId) ?? tickets[0];

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    apiClient
      .getModelInfo()
      .then(setModelInfo)
      .catch(() => setModelInfo(null));
  }, []);

  const runAnalysis = useCallback(async (ticketId: string) => {
    if (!ticketId) return;
    setAnalysisLoading(true);
    setAnalysisError(null);
    try {
      const res = await apiClient.analyzeTicket(ticketId);
      setAnalysis(res);
    } catch (err) {
      setAnalysis(null);
      setAnalysisError(err instanceof Error ? err.message : 'AI analysis failed.');
    } finally {
      setAnalysisLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedTicket?.id) {
      void runAnalysis(selectedTicket.id);
    }
  }, [selectedTicket?.id, runAnalysis]);

  if (!selectedTicket) {
    return (
      <div className="text-xs text-dark-on-surface-variant py-12 text-center">
        No tickets available.
      </div>
    );
  }

  const cls = analysis?.classification;
  const prio = analysis?.priority;
  const routing = analysis?.routing;
  const rag = analysis?.policyRetrieval;
  const llm = analysis?.llmSuggestion;

  const confPct = cls ? Math.round(cls.confidence * 100) : null;

  return (
    <div className="flex flex-col gap-5 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-dark-on-surface">
              AI Intelligence Workspace
            </h1>
            <DemoBadge label="ML + RAG ENGINE (SYNTHETIC DATA)" />
          </div>
          <p className="text-sm text-dark-on-surface-variant mt-1">
            Explainable TF-IDF + LogisticRegression classification, deterministic priority/routing, and approved-only policy RAG.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={analysisLoading}
            onClick={() => void runAnalysis(selectedTicket.id)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${analysisLoading ? 'animate-spin' : ''}`} />
            {analysisLoading ? 'Analysing...' : 'Re-run Analysis'}
          </button>
          <Link
            to="/policy-library"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high transition-colors"
          >
            <BookOpenCheck className="w-3.5 h-3.5 text-dark-secondary" />
            Open Policy Library
          </Link>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-sm bg-dark-primary-container/30 border border-electric-violet/50 text-xs text-dark-on-primary-container flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 4 KPI / Service Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Classifier Model</span>
            <Cpu className="w-4 h-4 text-dark-primary" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-lg font-semibold font-mono text-dark-on-surface">
              {modelInfo ? modelInfo.modelVersion : 'Loading...'}
            </span>
            <span className="text-xs font-medium text-dark-secondary">
              {modelInfo ? `F1 ${(modelInfo.metrics.f1_macro * 100).toFixed(0)}%` : '—'}
            </span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">
            {modelInfo?.metrics.calibrated ? 'Calibrated (synthetic test split)' : 'Uncalibrated (synthetic split)'}
          </p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Operator Governance</span>
            <span className="px-2 py-0.5 rounded-xs bg-dark-primary-container text-dark-on-primary-container text-[11px] font-medium">
              Sign-off
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">
              {tickets.filter((t) => t.status === 'Human Review' || t.status === 'Awaiting Sign-off').length}
            </span>
            <span className="text-xs text-dark-on-surface-variant">No auto-exec</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Pending operator decision</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Approved RAG Chunks</span>
            <BookOpenCheck className="w-4 h-4 text-dark-secondary" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">
              {modelInfo ? modelInfo.ragApprovedChunks : '—'}
            </span>
            <span className="text-xs text-warning">
              {modelInfo ? `${modelInfo.ragUnapprovedChunks} excluded` : ''}
            </span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Unapproved docs excluded</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Gemini LLM Service</span>
            <Sparkles className="w-4 h-4 text-dark-secondary" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-lg font-semibold text-dark-on-surface">
              {modelInfo?.geminiConfigured ? 'Configured' : 'Unavailable'}
            </span>
            <span className="px-2 py-0.5 rounded-xs bg-dark-surface-container-high border border-dark-outline-variant text-[11px] font-mono text-dark-on-surface-variant">
              {modelInfo?.geminiModel ?? '—'}
            </span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">
            {modelInfo?.geminiConfigured ? 'Backend-only grounded synthesis' : 'Set GEMINI_API_KEY in backend'}
          </p>
        </div>
      </div>

      {/* 3-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Ticket Selector */}
        <aside className="lg:col-span-3 rounded-md bg-dark-surface-container-low border border-dark-outline-variant overflow-hidden">
          <div className="px-4 py-3 border-b border-dark-outline-variant flex items-center justify-between">
            <h2 className="text-sm font-semibold text-dark-on-surface">Select Ticket</h2>
            <span className="text-xs font-mono text-dark-secondary">{tickets.length} Records</span>
          </div>
          <div className="divide-y divide-dark-outline-variant/60">
            {tickets.map((t) => {
              const active = selectedTicket.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left p-3.5 transition-colors ${
                    active
                      ? 'bg-dark-surface-container-high/80 border-l-2 border-l-electric-violet'
                      : 'hover:bg-dark-surface-container/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-dark-secondary">{t.id}</span>
                    <span className="text-[11px] text-dark-on-surface-variant">{t.priority}</span>
                  </div>
                  <div className="text-xs font-medium text-dark-on-surface mt-1 line-clamp-1">
                    {t.title}
                  </div>
                  <div className="text-[11px] text-dark-on-surface-variant mt-1">
                    {t.status} • {t.department}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center: Complaint, Real AI Analysis, Policy Retrieval, Gemini Suggestion */}
        <section className="lg:col-span-6 flex flex-col gap-4">
          <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dark-outline-variant">
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded-xs bg-electric-violet font-mono text-xs font-medium text-on-electric-violet">
                  {selectedTicket.id}
                </span>
                <h2 className="text-sm font-semibold text-dark-on-surface">
                  {selectedTicket.title}
                </h2>
              </div>
              <span className="font-mono text-[11px] text-dark-secondary">SQLITE RECORD</span>
            </div>

            {/* Source Input */}
            <div className="p-3.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-dark-on-surface-variant">
                <span>Original Student Complaint (Source Input)</span>
                <span>
                  {selectedTicket.studentName} ({selectedTicket.studentId}) • {selectedTicket.cohort}
                </span>
              </div>
              <p className="text-xs text-dark-on-surface mt-2 leading-relaxed">
                &ldquo;{selectedTicket.studentComplaint}&rdquo;
              </p>
            </div>

            {analysisError && (
              <div className="p-3 rounded-sm bg-critical-container/60 border border-critical/50 text-xs text-on-critical-container">
                AI Engine Error: {analysisError}
              </div>
            )}

            {analysisLoading && (
              <div className="p-4 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs text-dark-on-surface-variant">
                Running scikit-learn classifier, priority rules, routing, and RAG retrieval...
              </div>
            )}

            {!analysisLoading && cls && prio && routing && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-dark-on-surface">
                    ML Classification, Priority &amp; Routing
                  </span>
                  <span className="px-2 py-0.5 rounded-xs bg-electric-violet/20 text-dark-primary border border-electric-violet/40 text-[11px] font-medium">
                    {cls.modelVersion}
                  </span>
                </div>

                <p className="text-xs text-dark-on-surface leading-relaxed">{cls.explanation}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
                    <div className="text-[11px] text-dark-on-surface-variant">
                      Predicted Category
                    </div>
                    <div className="text-xs font-semibold text-dark-on-surface mt-1">
                      {cls.predictedCategory}
                    </div>
                  </div>
                  <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
                    <div className="text-[11px] text-dark-on-surface-variant">
                      Recommended Priority
                    </div>
                    <div className="text-xs font-semibold text-on-critical-container mt-1">
                      {prio.recommendedPriority} (score {prio.score})
                    </div>
                  </div>
                  <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
                    <div className="text-[11px] text-dark-on-surface-variant">
                      Suggested Department
                    </div>
                    <div className="text-xs font-semibold text-dark-on-surface mt-1">
                      {routing.recommendedDepartment}
                    </div>
                    {routing.alternativeDepartment && (
                      <div className="text-[11px] text-dark-secondary mt-0.5">
                        Alt: {routing.alternativeDepartment}
                      </div>
                    )}
                  </div>
                </div>

                {cls.lowConfidence && cls.uncertaintyReason && (
                  <div className="p-3 rounded-sm bg-warning-container/35 border border-warning/40 text-xs">
                    <div className="font-medium text-warning">Low-Confidence / Uncertainty</div>
                    <p className="text-on-warning-container mt-1">{cls.uncertaintyReason}</p>
                  </div>
                )}

                {prio.warnings.length > 0 && (
                  <div className="p-3 rounded-sm bg-warning-container/35 border border-warning/40 text-xs">
                    <div className="font-medium text-warning">Priority Warnings</div>
                    <ul className="mt-1 list-disc list-inside text-on-warning-container space-y-0.5">
                      {prio.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <div className="text-[11px] font-medium text-dark-on-surface-variant">
                    Priority Recommendation Reasons
                  </div>
                  <ul className="mt-1 space-y-1 text-xs text-dark-on-surface list-disc list-inside">
                    {prio.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs">
                  <div className="text-[11px] text-dark-on-surface-variant">Routing Rationale</div>
                  <p className="text-dark-on-surface mt-1">{routing.rationale}</p>
                </div>
              </div>
            )}
          </div>

          {/* Real RAG Policy Retrieval */}
          <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpenCheck className="w-4 h-4 text-dark-secondary" />
                <h3 className="text-sm font-semibold text-dark-on-surface">
                  Approved Policy Retrieval (RAG)
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 text-dark-on-secondary-container text-[11px] font-medium">
                {rag ? `${rag.approvedChunksSearched} Approved Chunks` : 'Approved Corpus Only'}
              </span>
            </div>

            {rag && !rag.insufficientEvidence && rag.passages.length > 0 ? (
              rag.passages.map((ref) => (
                <div
                  key={`${ref.docId}-${ref.page}-${ref.chunkIndex}`}
                  className="p-3.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium text-dark-on-surface">
                        {ref.docName}
                      </span>
                      <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/60 font-mono text-[11px] text-dark-secondary">
                        Page {ref.page} • Chunk {ref.chunkIndex}
                      </span>
                    </div>
                    <span className="font-mono text-dark-secondary">
                      Relevance: {(ref.relevanceScore * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="text-xs text-dark-on-surface leading-relaxed border-l-2 border-dark-outline pl-3">
                    &ldquo;{ref.excerpt}&rdquo;
                  </p>
                  <p className="text-[11px] text-dark-on-surface-variant">
                    Source Ref: {ref.docId} • Verified policy chunk
                  </p>
                </div>
              ))
            ) : (
              <div className="p-3.5 rounded-sm bg-warning-container/30 border border-warning/40 text-xs text-on-warning-container">
                {rag?.reason ?? 'No sufficiently relevant approved policy evidence found.'}
              </div>
            )}
          </div>

          {/* Gemini Grounded Suggestion */}
          <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-dark-primary" />
                <h3 className="text-sm font-semibold text-dark-on-surface">
                  Evidence-Grounded LLM Suggestion (Gemini)
                </h3>
              </div>
              <span
                className={`px-2 py-0.5 rounded-xs text-[11px] font-medium ${
                  llm?.status === 'available'
                    ? 'bg-success-container/70 text-on-success-container border border-success/40'
                    : 'bg-dark-surface-container-high text-dark-on-surface-variant border border-dark-outline-variant'
                }`}
              >
                {llm?.status === 'available' ? llm.model ?? 'Available' : 'Unavailable'}
              </span>
            </div>

            {llm?.status === 'available' && llm.suggestion ? (
              <p className="text-xs text-dark-on-surface leading-relaxed whitespace-pre-line">
                {llm.suggestion}
              </p>
            ) : (
              <p className="text-xs text-dark-on-surface-variant">
                {llm?.message ??
                  'Gemini service unavailable. Deterministic classification, priority, routing, and RAG citations remain active.'}
              </p>
            )}
          </div>
        </section>

        {/* Right: Model Explainability & Mandatory Human Review */}
        <aside className="lg:col-span-3 flex flex-col gap-4">
          <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-dark-primary" />
                <h2 className="text-sm font-semibold text-dark-on-surface">Model Explainability</h2>
              </div>
              <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 font-mono text-[11px] text-dark-secondary">
                {confPct !== null ? `${confPct}% Conf.` : '—'}
              </span>
            </div>

            <div className="text-xs">
              <div className="text-[11px] text-dark-on-surface-variant mb-1.5">
                Top Contributing Terms (TF-IDF × LogReg Coef)
              </div>
              {cls && cls.topTerms.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {cls.topTerms.map((t) => (
                    <div
                      key={t.term}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-xs bg-dark-surface-container border border-dark-outline-variant text-xs"
                    >
                      <span className="font-mono text-dark-on-surface">{t.term}</span>
                      <span
                        className={`font-mono ${
                          t.direction === 'supporting'
                            ? 'text-on-success-container'
                            : 'text-on-critical-container'
                        }`}
                      >
                        {t.weight >= 0 ? `+${t.weight.toFixed(3)}` : t.weight.toFixed(3)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-dark-on-surface-variant">
                  No weighted vocabulary terms matched.
                </p>
              )}
            </div>

            {cls && (
              <div className="text-xs pt-2 border-t border-dark-outline-variant/60">
                <div className="text-[11px] text-dark-on-surface-variant">Probability Calibration</div>
                <p className="text-dark-on-surface mt-0.5">
                  {cls.calibrated
                    ? 'Sigmoid calibration applied on synthetic training folds.'
                    : 'Uncalibrated raw LogisticRegression probabilities.'}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-md bg-dark-surface-container-low border border-warning/40 p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-warning">
              <ShieldAlert className="w-4 h-4" />
              <h2 className="text-sm font-semibold">Human Review Required</h2>
            </div>
            <p className="text-xs text-dark-on-surface-variant leading-relaxed">
              Department routing and status changes never execute automatically. Operator sign-off is logged in SQLite Audit History.
            </p>

            <div>
              <label className="block text-[11px] text-dark-on-surface-variant mb-1">
                Reviewer Notes
              </label>
              <textarea
                rows={3}
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                placeholder="Add rationale, policy override note, or escalation context..."
                className="w-full bg-dark-surface-container border border-dark-outline-variant rounded-sm p-2.5 text-xs text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-electric-violet"
              />
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={async () => {
                setIsSubmitting(true);
                try {
                  const dept = routing?.recommendedDepartment ?? selectedTicket.department;
                  const updated = await updateTicketStatus(
                    selectedTicket.id,
                    'Approved & Routed',
                    reviewerNotes || `Approved AI recommendation (${dept})`,
                    'Approved & Routed'
                  );
                  if (!updated.alreadyApproved) {
                    setReviewerNotes('');
                  }
                  notify(
                    updated.statusMessage ??
                      `Approved recommendation for ${selectedTicket.id} and logged to Audit History.`
                  );
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Failed to approve recommendation.');
                } finally {
                  setIsSubmitting(false);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium hover:bg-electric-violet/90 disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isSubmitting
                ? 'Processing...'
                : selectedTicket.status === 'Approved & Routed'
                  ? 'Already Approved'
                  : 'Approve Recommendation'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  setIsSubmitting(true);
                  try {
                    await updateTicketStatus(
                      selectedTicket.id,
                      'Overridden',
                      reviewerNotes || 'Manual override by Ops Lead',
                      'Overridden'
                    );
                    setReviewerNotes('');
                    notify(`Override logged for ${selectedTicket.id}.`);
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Failed to override.');
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="px-3 py-1.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high disabled:opacity-50"
              >
                Override
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  setIsSubmitting(true);
                  try {
                    await updateTicketStatus(
                      selectedTicket.id,
                      'Info Requested',
                      reviewerNotes || 'Requested additional telemetry',
                      'Info Requested'
                    );
                    setReviewerNotes('');
                    notify(`Info request logged for ${selectedTicket.id}.`);
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Failed to request info.');
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="px-3 py-1.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high disabled:opacity-50"
              >
                Request Info
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

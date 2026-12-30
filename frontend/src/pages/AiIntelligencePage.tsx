import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useOpsGuard } from '../context/OpsGuardContext';
import { DemoBadge } from '../components/Badges';

export function AiIntelligencePage() {
  const { tickets, updateTicketStatus } = useOpsGuard();
  const [selectedId, setSelectedId] = useState<string>(tickets[0]?.id ?? 'OPS-4821');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const selectedTicket = tickets.find((t) => t.id === selectedId) ?? tickets[0];

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-dark-on-surface">
              AI Intelligence Workspace
            </h1>
            <DemoBadge label="SYNTHETIC DEMO DATA" />
          </div>
          <p className="text-sm text-dark-on-surface-variant mt-1">
            Explainable AI-assisted operational decision support. All recommendations require human review.
          </p>
        </div>

        <Link
          to="/policy-library"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high transition-colors"
        >
          <BookOpenCheck className="w-3.5 h-3.5 text-dark-secondary" />
          Open Policy Library
        </Link>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-sm bg-dark-primary-container/30 border border-electric-violet/50 text-xs text-dark-on-primary-container flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Tickets Analysed</span>
            <DemoBadge label="Demo" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">142</span>
            <span className="text-xs font-medium text-dark-secondary">100% queue</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Active intake evaluated</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Requiring Human Review</span>
            <span className="px-2 py-0.5 rounded-xs bg-dark-primary-container text-dark-on-primary-container text-[11px] font-medium">
              Sign-off
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">24</span>
            <span className="text-xs text-dark-on-surface-variant">No auto-exec</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Pending operator decision</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Policy Matches</span>
            <BookOpenCheck className="w-4 h-4 text-dark-secondary" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">118</span>
            <span className="text-xs text-warning">24 missing</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Matched to demo corpus</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Low-Confidence (&lt;80%)</span>
            <AlertTriangle className="w-4 h-4 text-warning" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">9</span>
            <span className="px-2 py-0.5 rounded-xs bg-warning-container/80 border border-warning/40 text-[11px] font-medium text-on-warning-container">
              Manual Check
            </span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Ambiguous or missing data</p>
        </div>
      </div>

      {/* 3-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Ticket Selector */}
        <aside className="lg:col-span-3 rounded-md bg-dark-surface-container-low border border-dark-outline-variant overflow-hidden">
          <div className="px-4 py-3 border-b border-dark-outline-variant flex items-center justify-between">
            <h2 className="text-sm font-semibold text-dark-on-surface">Select Ticket</h2>
            <span className="text-xs font-mono text-dark-secondary">
              {tickets.length} Demo
            </span>
          </div>
          <div className="divide-y divide-dark-outline-variant/60">
            {tickets.slice(0, 5).map((t) => {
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
                    <span
                      className={`font-mono font-medium ${
                        t.confidence >= 85 ? 'text-dark-secondary' : 'text-warning'
                      }`}
                    >
                      {t.confidence}%
                    </span>
                  </div>
                  <div className="text-xs font-medium text-dark-on-surface mt-1 line-clamp-1">
                    {t.title}
                  </div>
                  <div
                    className={`text-[11px] mt-1 ${
                      t.confidence < 80 ? 'text-warning' : 'text-on-critical-container/80'
                    }`}
                  >
                    {t.workspaceTag}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center: Complaint, AI Analysis, Policy Retrieval */}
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
              <span className="font-mono text-[11px] text-dark-secondary">DEMO RECORD</span>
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

            {/* AI-Generated Analysis */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-dark-on-surface">
                  AI-Generated Analysis
                </span>
                <span className="px-2 py-0.5 rounded-xs bg-electric-violet/20 text-dark-primary border border-electric-violet/40 text-[11px] font-medium">
                  Generated Explanation — Unverified
                </span>
              </div>

              <div className="text-xs text-dark-on-surface-variant">AI-Generated Summary</div>
              <p className="text-xs text-dark-on-surface leading-relaxed -mt-2">
                {selectedTicket.aiSummary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
                  <div className="text-[11px] text-dark-on-surface-variant">
                    Issue Classification
                  </div>
                  <div className="text-xs font-semibold text-dark-on-surface mt-1">
                    {selectedTicket.aiClassification.replace(/^P\d\s—\s/, '')}
                  </div>
                </div>
                <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
                  <div className="text-[11px] text-dark-on-surface-variant">
                    Recommended Priority
                  </div>
                  <div className="text-xs font-semibold text-on-critical-container mt-1">
                    {selectedTicket.priority}
                  </div>
                </div>
                <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
                  <div className="text-[11px] text-dark-on-surface-variant">
                    Suggested Department
                  </div>
                  <div className="text-xs font-semibold text-dark-on-surface mt-1">
                    {selectedTicket.department}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-sm bg-critical-container/35 border border-critical/40 text-xs">
                  <div className="font-medium text-on-critical-container">Risk Indicators</div>
                  <p className="text-on-critical-container/90 mt-1">
                    {selectedTicket.riskIndicators.join(' • ')}
                  </p>
                </div>
                <div className="p-3 rounded-sm bg-warning-container/35 border border-warning/40 text-xs">
                  <div className="font-medium text-warning">Missing Information</div>
                  <p className="text-on-warning-container mt-1">
                    {selectedTicket.missingEvidence}
                  </p>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-dark-on-surface-variant">
                  Suggested Next Steps
                </div>
                <ol className="mt-1 space-y-1 text-xs text-dark-on-surface list-decimal list-inside">
                  {selectedTicket.suggestedNextSteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          {/* Policy Retrieval */}
          <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpenCheck className="w-4 h-4 text-dark-secondary" />
                <h3 className="text-sm font-semibold text-dark-on-surface">Policy Retrieval</h3>
              </div>
              <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 text-dark-on-secondary-container text-[11px] font-medium">
                Synthetic Demo Corpus
              </span>
            </div>

            {selectedTicket.policyRefs.length > 0 ? (
              selectedTicket.policyRefs.map((ref) => (
                <div
                  key={`${ref.docId}-${ref.section}`}
                  className="p-3.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium text-dark-on-surface">
                        {ref.docName}
                      </span>
                      <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/60 font-mono text-[11px] text-dark-secondary">
                        Page {ref.page} • Sec {ref.section}
                      </span>
                    </div>
                    <span className="font-mono text-dark-secondary">
                      Relevance: {ref.relevance}%
                    </span>
                  </div>
                  <p className="text-xs text-dark-on-surface leading-relaxed border-l-2 border-dark-outline pl-3">
                    &ldquo;{ref.excerpt}&rdquo;
                  </p>
                  <p className="text-[11px] text-dark-on-surface-variant">
                    Source Ref: {ref.docId} • Synthetic demonstration passage (not an official policy)
                  </p>
                </div>
              ))
            ) : (
              <div className="p-4 rounded-sm bg-warning-container/30 border border-warning/40 text-xs text-on-warning-container">
                No verified policy passage retrieved for this ticket in the synthetic demo corpus.
              </div>
            )}
          </div>
        </section>

        {/* Right: Explainability & Human Review */}
        <aside className="lg:col-span-3 flex flex-col gap-4">
          <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-dark-primary" />
                <h2 className="text-sm font-semibold text-dark-on-surface">Explainability</h2>
              </div>
              <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 font-mono text-[11px] text-dark-secondary">
                {selectedTicket.confidence}% Conf.
              </span>
            </div>

            <div className="text-xs">
              <div className="text-[11px] text-dark-on-surface-variant">What the AI Detected</div>
              <p className="text-dark-on-surface mt-0.5">{selectedTicket.whatAiDetected}</p>
            </div>

            <div className="text-xs">
              <div className="text-[11px] text-dark-on-surface-variant">Supporting Evidence</div>
              <p className="text-dark-on-surface mt-0.5">{selectedTicket.supportingEvidence}</p>
            </div>

            <div className="text-xs">
              <div className="text-[11px] text-dark-on-surface-variant">Missing Evidence</div>
              <p className="text-warning mt-0.5">{selectedTicket.missingEvidence}</p>
            </div>

            <div className="text-xs">
              <div className="text-[11px] text-dark-on-surface-variant">Reason for Priority</div>
              <p className="text-dark-on-surface mt-0.5">{selectedTicket.reasonForPriority}</p>
            </div>

            <div className="p-2.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs">
              <div className="text-[11px] text-dark-on-surface-variant">
                Alternative Classification
              </div>
              <div className="text-dark-on-surface mt-0.5 font-medium">
                {selectedTicket.alternativeClassification}
              </div>
            </div>
          </div>

          <div className="rounded-md bg-dark-surface-container-low border border-warning/40 p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 text-warning">
              <ShieldAlert className="w-4 h-4" />
              <h2 className="text-sm font-semibold">Human Review Required</h2>
            </div>
            <p className="text-xs text-dark-on-surface-variant leading-relaxed">
              No AI recommendation executes automatically. Operator sign-off is logged in Audit History.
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
              onClick={async () => {
                try {
                  await updateTicketStatus(
                    selectedTicket.id,
                    'Approved & Routed',
                    reviewerNotes || `Approved AI recommendation for ${selectedTicket.department}`,
                    'Approved & Routed'
                  );
                  setReviewerNotes('');
                  notify(`Approved recommendation for ${selectedTicket.id} and logged to Audit History.`);
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Failed to approve recommendation.');
                }
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium hover:bg-electric-violet/90"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approve Recommendation
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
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
                  }
                }}
                className="px-3 py-1.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high"
              >
                Override
              </button>
              <button
                type="button"
                onClick={async () => {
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
                  }
                }}
                className="px-3 py-1.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high"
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

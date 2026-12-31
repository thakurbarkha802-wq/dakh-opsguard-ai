import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { useOpsGuard } from '../context/OpsGuardContext';
import { DEPARTMENT_WORKLOAD_DATA, REQUEST_VOLUME_DATA } from '../data/demoData';
import {
  ConfidenceIndicator,
  DemoBadge,
  PriorityBadge,
  SlaBadge,
  StatusBadge,
} from '../components/Badges';

export function DashboardPage() {
  const { tickets, globalSearch, updateTicketStatus, runSimulatedTriage } = useOpsGuard();
  const [selectedId, setSelectedId] = useState<string>(tickets[0]?.id ?? 'OPS-4821');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredTickets = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesPriority = priorityFilter === 'All' || t.priority === priorityFilter;
      const matchesSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchesPriority && matchesSearch;
    });
  }, [tickets, priorityFilter, globalSearch]);

  const selectedTicket =
    tickets.find((t) => t.id === selectedId) ?? filteredTickets[0] ?? tickets[0];

  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const slaPieData = [
    { name: 'Within SLA', value: 94.2, color: '#10B981' },
    { name: 'Breached', value: 5.8, color: '#1A2133' },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-[1440px] mx-auto">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-dark-on-surface">
              Operational Intelligence
            </h1>
            <DemoBadge label="DEMO DATA" />
          </div>
          <p className="text-sm text-dark-on-surface-variant mt-1">
            Monitor, prioritise and resolve student support requests.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFilterBar((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filter Queue
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                const msg = await runSimulatedTriage();
                notify(msg);
              } catch (err) {
                notify(err instanceof Error ? err.message : 'Failed to run triage.');
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium hover:bg-electric-violet/90 transition-colors shadow-sm shadow-electric-violet/30"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Run AI Triage
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="px-4 py-2.5 rounded-sm bg-dark-primary-container/30 border border-electric-violet/50 text-xs text-dark-on-primary-container flex items-center justify-between">
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {showFilterBar && (
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-sm bg-dark-surface-container-low border border-dark-outline-variant">
          <span className="text-xs text-dark-on-surface-variant mr-2">Priority Filter:</span>
          {['All', 'Critical', 'High', 'Medium', 'Low'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-2.5 py-1 rounded-xs text-xs font-medium transition-colors ${
                priorityFilter === p
                  ? 'bg-electric-violet text-on-electric-violet'
                  : 'bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Total Requests</span>
            <DemoBadge label="Demo" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">1,284</span>
            <span className="text-xs font-medium text-dark-secondary">+6.4% vs 7d</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">1,142 resolved + 142 open</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Open Cases</span>
            <DemoBadge label="Demo" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">142</span>
            <span className="text-xs font-medium text-dark-primary">18 review</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Active across 5 departments</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Critical Cases</span>
            <AlertCircle className="w-4 h-4 text-on-critical-container" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">7</span>
            <span className="px-2 py-0.5 rounded-xs bg-critical-container/80 border border-critical/40 text-[11px] font-medium text-on-critical-container">
              2 &lt;1h SLA
            </span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">P1 immediate escalation</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>SLA At Risk</span>
            <Clock className="w-4 h-4 text-warning" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">14</span>
            <span className="px-2 py-0.5 rounded-xs bg-warning-container/80 border border-warning/40 text-[11px] font-medium text-on-warning-container">
              &lt;2h window
            </span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Approaching breach limit</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Resolved Cases</span>
            <CheckCircle2 className="w-4 h-4 text-success" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">1,142</span>
            <span className="text-xs font-medium text-on-success-container">94.2% met</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Closed within SLA (Demo)</p>
        </div>
      </div>

      {/* Main Split: Triage Table + AI Intelligence Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Main Triage Queue Table */}
        <section className="xl:col-span-8 rounded-md bg-dark-surface-container-low border border-dark-outline-variant overflow-hidden">
          <div className="px-4 py-3 border-b border-dark-outline-variant flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-dark-on-surface">Main Triage Queue</h2>
              <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 text-dark-on-secondary-container text-[11px] font-medium">
                {filteredTickets.length} Sample Cases • DEMO DATA
              </span>
            </div>
            <span className="text-xs text-dark-on-surface-variant">
              Select a row to inspect AI &amp; policy evidence
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-outline-variant bg-dark-surface-container/60 text-[11px] font-medium text-dark-on-surface-variant">
                  <th className="py-2.5 px-3">Ticket ID</th>
                  <th className="py-2.5 px-3">Issue Description</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">SLA</th>
                  <th className="py-2.5 px-3">Conf.</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-outline-variant/60 text-xs">
                {filteredTickets.map((ticket) => {
                  const isSelected = selectedTicket?.id === ticket.id;
                  return (
                    <tr
                      key={ticket.id}
                      onClick={() => setSelectedId(ticket.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-dark-surface-container-high/70 border-l-2 border-l-electric-violet'
                          : 'hover:bg-dark-surface-container/50'
                      }`}
                    >
                      <td className="py-3 px-3 font-mono text-dark-secondary whitespace-nowrap">
                        {ticket.id}
                      </td>
                      <td className="py-3 px-3 max-w-[210px]">
                        <div className="font-medium text-dark-on-surface leading-snug">
                          {ticket.title}
                        </div>
                        <div className="text-[11px] text-dark-on-surface-variant mt-0.5 truncate">
                          {ticket.subtitle}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-dark-on-surface-variant whitespace-nowrap">
                        {ticket.category}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td className="py-3 px-3 text-dark-on-surface whitespace-nowrap">
                        {ticket.department}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <SlaBadge sla={ticket.sla} state={ticket.slaState} />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <ConfidenceIndicator value={ticket.confidence} />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <StatusBadge status={ticket.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: AI Intelligence Inspector */}
        {selectedTicket && (
          <aside className="xl:col-span-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-xs bg-electric-violet flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-on-electric-violet" />
                </div>
                <h2 className="text-sm font-semibold text-dark-on-surface">AI Intelligence</h2>
                <DemoBadge label="Demo" />
              </div>
              <span className="px-2 py-0.5 rounded-xs bg-dark-primary-container/60 border border-electric-violet/40 font-mono text-xs text-dark-on-primary-container">
                {selectedTicket.id}
              </span>
            </div>

            <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-dark-on-surface-variant">AI Classification</span>
                <span className="px-2 py-0.5 rounded-xs bg-dark-surface-container-high text-dark-on-surface font-medium">
                  Route: {selectedTicket.department}
                </span>
              </div>
              <p className="text-sm font-semibold text-dark-on-surface mt-1.5">
                {selectedTicket.aiClassification}
              </p>
            </div>

            <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-dark-on-surface-variant">AI-Generated Inference</span>
                <span className="px-2 py-0.5 rounded-xs bg-electric-violet/20 text-dark-primary border border-electric-violet/40 font-medium">
                  Unverified Draft
                </span>
              </div>
              <div>
                <div className="text-[11px] font-medium text-dark-on-surface-variant">
                  Risk Explanation
                </div>
                <p className="text-xs text-dark-on-surface mt-0.5 leading-relaxed">
                  {selectedTicket.riskExplanation}
                </p>
              </div>
              <div>
                <div className="text-[11px] font-medium text-dark-on-surface-variant">
                  Suggested Resolution
                </div>
                <p className="text-xs text-dark-on-surface mt-0.5 leading-relaxed">
                  {selectedTicket.suggestedResolution}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-dark-on-surface-variant">Policy Evidence</span>
                <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 text-dark-on-secondary-container font-medium">
                  Demo Policy
                </span>
              </div>
              {selectedTicket.policyRefs.length > 0 ? (
                <div className="mt-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-dark-on-surface truncate">
                      {selectedTicket.policyRefs[0].docName}
                    </span>
                    <span className="font-mono text-dark-secondary shrink-0 ml-2">
                      p. [{selectedTicket.policyRefs[0].page}] • Sec [{selectedTicket.policyRefs[0].section}]
                    </span>
                  </div>
                  <p className="text-[11px] text-dark-on-surface-variant mt-1">
                    Synthetic demonstration reference only — not an official policy citation.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-warning mt-1.5">
                  No matching policy document found in synthetic demo corpus.
                </p>
              )}
            </div>

            {selectedTicket.humanReviewNote && (
              <div className="px-3 py-2 rounded-sm bg-warning-container/40 border border-warning/40 flex items-center gap-2 text-xs text-on-warning-container">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-warning" />
                <span className="truncate">{selectedTicket.humanReviewNote}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  setIsSubmitting(true);
                  try {
                    const updated = await updateTicketStatus(
                      selectedTicket.id,
                      'Approved & Routed',
                      `Routed to ${selectedTicket.department}`,
                      'Approved & Routed'
                    );
                    notify(
                      updated.statusMessage ??
                        `Approved & routed ${selectedTicket.id} to ${selectedTicket.department}.`
                    );
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Failed to update ticket.');
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium hover:bg-electric-violet/90 disabled:opacity-50 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isSubmitting
                  ? 'Processing...'
                  : selectedTicket.status === 'Approved & Routed'
                    ? 'Already Approved'
                    : 'Approve & Route'}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  setIsSubmitting(true);
                  try {
                    await updateTicketStatus(
                      selectedTicket.id,
                      'Overridden',
                      'Operator requested manual override',
                      'Overridden'
                    );
                    notify(`Marked ${selectedTicket.id} as Overridden.`);
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Failed to override ticket.');
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="px-3.5 py-2 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high disabled:opacity-50 transition-colors"
              >
                Override
              </button>
            </div>
            <p className="text-[11px] text-center text-dark-on-surface-variant">
              Operator sign-off required before routing or student notification
            </p>
          </aside>
        )}
      </div>

      {/* Bottom 4 Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Request Volume */}
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold text-dark-on-surface">Request Volume</h3>
              <p className="text-xs text-dark-on-surface-variant">7-day total: 1,284</p>
            </div>
            <span className="text-xs font-mono text-dark-on-surface-variant">7D</span>
          </div>
          <div className="h-32 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={REQUEST_VOLUME_DATA}>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#A6B0CA', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(124, 58, 237, 0.1)' }}
                  contentStyle={{
                    backgroundColor: '#1A2133',
                    borderColor: '#2A334B',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {REQUEST_VOLUME_DATA.map((entry) => (
                    <Cell
                      key={entry.day}
                      fill={entry.highlight ? '#7C3AED' : '#2B334A'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-dark-outline-variant/60 text-[11px]">
            <span className="text-dark-on-surface-variant">Peak: Fri (248)</span>
            <span className="font-mono text-dark-secondary">DEMO DATA</span>
          </div>
        </div>

        {/* Card 2: Priority Distribution */}
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold text-dark-on-surface">Priority Distribution</h3>
              <p className="text-xs text-dark-on-surface-variant">Active open queue</p>
            </div>
            <span className="text-xs font-mono text-dark-on-surface-variant">142</span>
          </div>

          <div className="my-4 flex flex-col gap-4">
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-dark-surface-container-highest">
              <div className="bg-critical h-full" style={{ width: '5%' }} />
              <div className="bg-warning h-full" style={{ width: '24%' }} />
              <div className="bg-cyan-highlight h-full" style={{ width: '45%' }} />
              <div className="bg-dark-outline h-full" style={{ width: '26%' }} />
            </div>

            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-dark-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-critical" /> Critical
                </span>
                <span className="font-mono text-dark-on-surface">7</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-dark-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-warning" /> High
                </span>
                <span className="font-mono text-dark-on-surface">34</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-dark-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-cyan-highlight" /> Medium
                </span>
                <span className="font-mono text-dark-on-surface">64</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-dark-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-dark-outline" /> Low
                </span>
                <span className="font-mono text-dark-on-surface">37</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-dark-outline-variant/60 text-[11px]">
            <span className="text-dark-on-surface-variant">142 open cases</span>
            <span className="font-mono text-dark-secondary">DEMO DATA</span>
          </div>
        </div>

        {/* Card 3: Department Workload */}
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold text-dark-on-surface">Department Workload</h3>
              <p className="text-xs text-dark-on-surface-variant">Open cases by queue</p>
            </div>
            <span className="text-xs font-mono text-dark-on-surface-variant">142</span>
          </div>

          <div className="my-3 flex flex-col gap-2">
            {DEPARTMENT_WORKLOAD_DATA.map((dept) => (
              <div key={dept.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-dark-on-surface-variant truncate">{dept.name}</span>
                  <span className="font-mono text-dark-on-surface">{dept.count}</span>
                </div>
                <div className="h-1.5 rounded-full bg-dark-surface-container-highest overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.round((dept.count / 42) * 100)}%`,
                      backgroundColor: dept.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-dark-outline-variant/60 text-[11px]">
            <span className="text-dark-on-surface-variant">5 active queues</span>
            <span className="font-mono text-dark-secondary">DEMO DATA</span>
          </div>
        </div>

        {/* Card 4: SLA Compliance */}
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold text-dark-on-surface">SLA Compliance</h3>
              <p className="text-xs text-dark-on-surface-variant">1,076 / 1,142 resolved in SLA</p>
            </div>
            <span className="text-xs font-medium text-on-success-container">Target 90%</span>
          </div>

          <div className="my-3 flex items-center gap-4">
            <div className="w-20 h-20 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slaPieData}
                    dataKey="value"
                    innerRadius={24}
                    outerRadius={34}
                    startAngle={90}
                    endAngle={-270}
                    stroke="none"
                  >
                    {slaPieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div>
              <div className="text-2xl font-semibold text-on-success-container tabular-nums">
                94.2%
              </div>
              <p className="text-xs text-dark-on-surface-variant mt-0.5">
                Median 1h 18m response
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-dark-outline-variant/60 text-[11px]">
            <span className="text-dark-on-surface-variant">+4.2% above threshold</span>
            <span className="font-mono text-dark-secondary">DEMO DATA</span>
          </div>
        </div>
      </div>
    </div>
  );
}

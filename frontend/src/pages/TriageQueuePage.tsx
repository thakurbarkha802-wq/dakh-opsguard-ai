import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUp,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useOpsGuard } from '../context/OpsGuardContext';
import { DemoBadge, PriorityBadge } from '../components/Badges';
import { Priority } from '../types/opsguard';

const PRIORITY_RANK: Record<Priority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function TriageQueuePage() {
  const {
    tickets,
    departments: departmentRecords,
    globalSearch,
    updateTicketStatus,
    updateTicketPriority,
    assignTicketDepartment,
    bulkAssignDepartment,
    runSimulatedTriage,
  } = useOpsGuard();

  const [selectedTicketId, setSelectedTicketId] = useState<string>(tickets[0]?.id ?? 'OPS-4821');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [localSearch, setLocalSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'priority' | 'sla' | 'confidence'>('priority');
  const [bulkDepartment, setBulkDepartment] = useState('Infrastructure Ops');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const departments =
    departmentRecords.length > 0
      ? departmentRecords.map((d) => d.name)
      : Array.from(new Set(tickets.map((t) => t.department)));
  const statuses = Array.from(new Set(tickets.map((t) => t.status)));

  const filteredTickets = useMemo(() => {
    const q = (localSearch || globalSearch).trim().toLowerCase();
    return tickets
      .filter((t) => {
        const matchQ =
          !q ||
          t.id.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.studentName.toLowerCase().includes(q) ||
          t.department.toLowerCase().includes(q);
        const matchP = priorityFilter === 'All' || t.priority === priorityFilter;
        const matchD = departmentFilter === 'All' || t.department === departmentFilter;
        const matchS = statusFilter === 'All' || t.status === statusFilter;
        return matchQ && matchP && matchD && matchS;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (sortBy === 'confidence') return b.confidence - a.confidence;
        return a.sla.localeCompare(b.sla);
      });
  }, [tickets, localSearch, globalSearch, priorityFilter, departmentFilter, statusFilter, sortBy]);

  const selectedTicket =
    tickets.find((t) => t.id === selectedTicketId) ?? filteredTickets[0] ?? tickets[0];

  const toggleAll = () => {
    if (checkedIds.length === filteredTickets.length) {
      setCheckedIds([]);
    } else {
      setCheckedIds(filteredTickets.map((t) => t.id));
    }
  };

  const toggleOne = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleExportSelected = () => {
    const rows = tickets.filter((t) => checkedIds.includes(t.id));
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'opsguard-demo-triage-export.json';
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} synthetic ticket(s) as JSON.`);
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-dark-on-surface">
              Triage Queue
            </h1>
            <DemoBadge label="SYNTHETIC DEMO DATA" />
          </div>
          <p className="text-sm text-dark-on-surface-variant mt-1">
            Review, prioritise and manage incoming operational requests.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3 py-2 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs text-dark-on-surface-variant">
            View State: <span className="text-dark-on-surface font-medium">Active Queue (Demo)</span>
          </div>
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium hover:bg-electric-violet/90 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Run AI Triage
          </button>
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

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Total Tickets</span>
            <DemoBadge label="Demo" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">142</span>
            <span className="text-xs font-medium text-dark-secondary">+12 today</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Active intake queue</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Critical</span>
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
            <span>High Priority</span>
            <ArrowUp className="w-4 h-4 text-warning" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">34</span>
            <span className="text-xs text-dark-on-surface-variant">24% share</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Urgent student blockers</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>Awaiting Review</span>
            <span className="px-2 py-0.5 rounded-xs bg-dark-primary-container text-dark-on-primary-container text-[11px] font-medium">
              AI Ready
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">24</span>
            <span className="text-xs text-dark-on-surface-variant">Human sign-off</span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Pending operator approval</p>
        </div>

        <div className="p-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-dark-on-surface-variant">
            <span>SLA Breached</span>
            <Clock className="w-4 h-4 text-on-critical-container" />
          </div>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-2xl font-semibold tabular-nums">3</span>
            <span className="px-2 py-0.5 rounded-xs bg-critical-container/80 border border-critical/40 text-[11px] font-medium text-on-critical-container">
              Overdue
            </span>
          </div>
          <p className="text-xs text-dark-on-surface-variant mt-2">Requires immediate action</p>
        </div>
      </div>

      {/* Filter & Bulk Operations Bar */}
      <div className="p-3 rounded-md bg-dark-surface-container-low border border-dark-outline-variant flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-dark-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter by ticket ID, student, or description..."
              className="w-full bg-dark-surface-container border border-dark-outline-variant rounded-sm pl-8 pr-3 py-1.5 text-xs text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-electric-violet"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-dark-surface-container border border-dark-outline-variant rounded-sm px-3 py-1.5 text-xs text-dark-on-surface"
          >
            <option value="All">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="bg-dark-surface-container border border-dark-outline-variant rounded-sm px-3 py-1.5 text-xs text-dark-on-surface"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-dark-surface-container border border-dark-outline-variant rounded-sm px-3 py-1.5 text-xs text-dark-on-surface"
          >
            <option value="All">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'priority' | 'sla' | 'confidence')}
            className="bg-dark-surface-container border border-dark-outline-variant rounded-sm px-3 py-1.5 text-xs text-dark-on-surface"
          >
            <option value="priority">Sort: Priority</option>
            <option value="sla">Sort: SLA</option>
            <option value="confidence">Sort: Confidence</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-dark-outline-variant/60">
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded-xs bg-dark-surface-container border border-dark-outline-variant font-mono text-dark-secondary">
              {checkedIds.length} selected
            </span>
            <span className="text-dark-on-surface-variant">
              Select tickets to enable safe bulk operations (confirmation required)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={checkedIds.length === 0}
              onClick={() => setShowBulkModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs text-dark-on-surface disabled:opacity-40 hover:bg-dark-surface-container-high"
            >
              <Building2 className="w-3.5 h-3.5" />
              Assign Department
            </button>
            <button
              type="button"
              disabled={checkedIds.length === 0}
              onClick={() =>
                notify(`Reviewer reassignment queued for ${checkedIds.length} ticket(s) (Demo).`)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs text-dark-on-surface disabled:opacity-40 hover:bg-dark-surface-container-high"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Change Reviewer
            </button>
            <button
              type="button"
              disabled={checkedIds.length === 0}
              onClick={handleExportSelected}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs text-dark-on-surface disabled:opacity-40 hover:bg-dark-surface-container-high"
            >
              <Download className="w-3.5 h-3.5" />
              Export Selected
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Incoming Requests + Ticket Details Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <section
          className={`${
            drawerOpen ? 'xl:col-span-8' : 'xl:col-span-12'
          } rounded-md bg-dark-surface-container-low border border-dark-outline-variant overflow-hidden`}
        >
          <div className="px-4 py-3 border-b border-dark-outline-variant flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-dark-on-surface">Incoming Requests</h2>
              <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 text-dark-on-secondary-container text-[11px] font-medium">
                {filteredTickets.length} Sample Tickets • DEMO DATA
              </span>
            </div>
            <span className="text-xs text-dark-on-surface-variant">Select row for details</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-outline-variant bg-dark-surface-container/60 text-[11px] font-medium text-dark-on-surface-variant">
                  <th className="py-2.5 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={
                        filteredTickets.length > 0 && checkedIds.length === filteredTickets.length
                      }
                      onChange={toggleAll}
                      aria-label="Select all tickets"
                      className="rounded border-dark-outline bg-dark-surface-container text-electric-violet focus:ring-electric-violet"
                    />
                  </th>
                  <th className="py-2.5 px-3">Ticket ID</th>
                  <th className="py-2.5 px-3">Issue Description</th>
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Department</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-outline-variant/60 text-xs">
                {filteredTickets.map((ticket) => {
                  const isSelected = selectedTicket?.id === ticket.id;
                  return (
                    <tr
                      key={ticket.id}
                      onClick={() => {
                        setSelectedTicketId(ticket.id);
                        setDrawerOpen(true);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-dark-surface-container-high/70 border-l-2 border-l-electric-violet'
                          : 'hover:bg-dark-surface-container/50'
                      }`}
                    >
                      <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={checkedIds.includes(ticket.id)}
                          onChange={() => toggleOne(ticket.id)}
                          aria-label={`Select ${ticket.id}`}
                          className="rounded border-dark-outline bg-dark-surface-container text-electric-violet focus:ring-electric-violet"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono text-dark-secondary whitespace-nowrap">
                        {ticket.id}
                      </td>
                      <td className="py-3 px-3 max-w-[230px]">
                        <div className="font-medium text-dark-on-surface">{ticket.title}</div>
                        <div className="text-[11px] text-dark-on-surface-variant mt-0.5 truncate">
                          {ticket.subtitle}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-dark-on-surface whitespace-nowrap">
                        {ticket.studentName}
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Ticket Details Drawer */}
        {drawerOpen && selectedTicket && (
          <aside className="xl:col-span-4 rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-xs bg-electric-violet flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-on-electric-violet" />
                </div>
                <h2 className="text-sm font-semibold text-dark-on-surface">Ticket Details</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-xs bg-dark-primary-container/60 border border-electric-violet/40 font-mono text-xs text-dark-on-primary-container">
                  {selectedTicket.id}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close ticket details"
                  className="text-dark-on-surface-variant hover:text-dark-on-surface"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-dark-on-surface-variant">
                Full Issue Description
              </div>
              <p className="text-xs text-dark-on-surface mt-1 leading-relaxed">
                {selectedTicket.fullDescription}
              </p>
            </div>

            <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs">
              <div className="text-[11px] text-dark-on-surface-variant">Student-Submitted Info</div>
              <div className="flex items-center justify-between mt-1 font-medium text-dark-on-surface">
                <span>
                  {selectedTicket.studentName} ({selectedTicket.studentId})
                </span>
                <span className="text-dark-secondary">{selectedTicket.cohort}</span>
              </div>
              <p className="text-[11px] text-dark-on-surface-variant mt-1">
                Submitted via {selectedTicket.submittedVia}
                {selectedTicket.attachment ? ` • Attachment: ${selectedTicket.attachment}` : ''}
              </p>
            </div>

            <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-dark-on-surface-variant">AI-Generated Summary</span>
                <span className="px-2 py-0.5 rounded-xs bg-electric-violet/20 text-dark-primary border border-electric-violet/40 font-medium">
                  Unverified Draft
                </span>
              </div>
              <p className="text-xs text-dark-on-surface leading-relaxed">
                {selectedTicket.aiSummary}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div>
                  <label className="block text-[11px] text-dark-on-surface-variant mb-1">
                    Priority (Persisted)
                  </label>
                  <select
                    value={selectedTicket.priority}
                    onChange={async (e) => {
                      const nextPriority = e.target.value as Priority;
                      try {
                        await updateTicketPriority(selectedTicket.id, nextPriority);
                        notify(`Updated ${selectedTicket.id} priority to ${nextPriority}.`);
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Failed to update priority.');
                      }
                    }}
                    className="w-full bg-dark-surface-container-low border border-dark-outline-variant rounded-xs px-2 py-1 text-xs text-dark-on-surface"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-dark-on-surface-variant mb-1">
                    Department (Persisted)
                  </label>
                  <select
                    value={selectedTicket.department}
                    onChange={async (e) => {
                      const nextDept = e.target.value;
                      try {
                        await assignTicketDepartment(selectedTicket.id, nextDept);
                        notify(`Assigned ${selectedTicket.id} to ${nextDept}.`);
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Failed to assign department.');
                      }
                    }}
                    className="w-full bg-dark-surface-container-low border border-dark-outline-variant rounded-xs px-2 py-1 text-xs text-dark-on-surface"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-dark-on-surface-variant">Relevant Policy Evidence</span>
                <span className="px-2 py-0.5 rounded-xs bg-dark-secondary-container/70 text-dark-on-secondary-container font-medium">
                  Demo Policy
                </span>
              </div>
              {selectedTicket.policyRefs.length > 0 ? (
                <div className="flex items-center justify-between mt-1.5 font-mono">
                  <span className="text-dark-on-surface truncate">
                    {selectedTicket.policyRefs[0].docName}
                  </span>
                  <span className="text-dark-secondary shrink-0 ml-2">
                    p. [{selectedTicket.policyRefs[0].page}] • Sec [{selectedTicket.policyRefs[0].section}]
                  </span>
                </div>
              ) : (
                <p className="text-warning mt-1.5">No verified policy matched.</p>
              )}
            </div>

            <div className="p-3 rounded-sm bg-warning-container/40 border border-warning/40 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-warning">
                <AlertTriangle className="w-3.5 h-3.5" />
                Missing Information
              </div>
              <p className="text-on-warning-container mt-1">{selectedTicket.missingEvidence}</p>
            </div>

            <div>
              <div className="text-[11px] font-medium text-dark-on-surface-variant">
                Suggested Next Steps
              </div>
              <ol className="mt-1 space-y-1 text-xs text-dark-on-surface list-decimal list-inside">
                {selectedTicket.suggestedNextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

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
                      `Approved from Triage Queue to ${selectedTicket.department}`,
                      'Approved & Routed'
                    );
                    notify(updated.statusMessage ?? `Approved & routed ${selectedTicket.id}.`);
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Failed to approve ticket.');
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium hover:bg-electric-violet/90 disabled:opacity-50"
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
                      'Info Requested',
                      'Requested missing HAR/evidence from student',
                      'Info Requested'
                    );
                    notify(`Info request logged for ${selectedTicket.id}.`);
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Failed to request info.');
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="px-3.5 py-2 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-medium text-dark-on-surface hover:bg-dark-surface-container-high disabled:opacity-50"
              >
                Request Info
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Bulk Assign Confirmation Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md rounded-md bg-dark-surface-container border border-dark-outline-variant p-5 flex flex-col gap-4">
            <h3 className="text-base font-semibold text-dark-on-surface">
              Confirm Bulk Department Assignment
            </h3>
            <p className="text-xs text-dark-on-surface-variant">
              Assign {checkedIds.length} selected demo ticket(s) ({checkedIds.join(', ')}) to:
            </p>
            <select
              value={bulkDepartment}
              onChange={(e) => setBulkDepartment(e.target.value)}
              className="bg-dark-surface-container-low border border-dark-outline-variant rounded-sm px-3 py-2 text-xs text-dark-on-surface"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="px-3.5 py-1.5 rounded-sm bg-dark-surface-container-low border border-dark-outline-variant text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await bulkAssignDepartment(checkedIds, bulkDepartment);
                    notify(`Assigned ${checkedIds.length} ticket(s) to ${bulkDepartment}.`);
                    setCheckedIds([]);
                    setShowBulkModal(false);
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Bulk assignment failed.');
                  }
                }}
                className="px-4 py-1.5 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium"
              >
                Confirm Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

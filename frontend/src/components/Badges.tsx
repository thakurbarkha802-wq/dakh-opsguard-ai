import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Minus,
  ShieldAlert,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Priority, SlaState, TicketStatus, VerificationStatus } from '../types/opsguard';

export function DemoBadge({ label = 'DEMO DATA' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs bg-dark-surface-container-high border border-dark-outline-variant text-[11px] font-medium text-dark-on-surface-variant tracking-wide uppercase">
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const styles: Record<Priority, string> = {
    Critical: 'bg-critical-container/80 text-on-critical-container border-critical/40',
    High: 'bg-warning-container/80 text-on-warning-container border-warning/40',
    Medium: 'bg-dark-surface-container-high text-dark-on-surface border-dark-outline-variant',
    Low: 'bg-dark-surface-container text-dark-on-surface-variant border-dark-outline-variant',
  };

  const icons: Record<Priority, JSX.Element> = {
    Critical: <AlertCircle className="w-3 h-3" />,
    High: <ArrowUp className="w-3 h-3" />,
    Medium: <Minus className="w-3 h-3" />,
    Low: <ArrowDown className="w-3 h-3" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-xs font-medium ${styles[priority]}`}
    >
      {icons[priority]}
      {priority}
    </span>
  );
}

export function SlaBadge({ sla, state }: { sla: string; state: SlaState }) {
  const styles: Record<SlaState, string> = {
    critical: 'bg-critical-container/70 text-on-critical-container border-critical/40',
    warning: 'bg-warning-container/70 text-on-warning-container border-warning/40',
    normal: 'text-dark-on-surface-variant border-transparent',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border font-mono text-xs tabular-nums ${styles[state]}`}
    >
      {state !== 'normal' && <Clock className="w-3 h-3" />}
      {sla}
    </span>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const map: Record<TicketStatus, { cls: string; icon: JSX.Element }> = {
    'Human Review': {
      cls: 'bg-dark-primary-container/80 text-dark-on-primary-container border-electric-violet/40',
      icon: <UserCheck className="w-3 h-3" />,
    },
    'Awaiting Sign-off': {
      cls: 'bg-dark-surface-container-high text-dark-on-surface-variant border-dark-outline-variant',
      icon: <Clock className="w-3 h-3" />,
    },
    'Auto-Matched': {
      cls: 'bg-dark-secondary-container/80 text-dark-on-secondary-container border-cyan-highlight/30',
      icon: <Sparkles className="w-3 h-3" />,
    },
    Escalated: {
      cls: 'bg-critical-container/80 text-on-critical-container border-critical/40',
      icon: <ShieldAlert className="w-3 h-3" />,
    },
    Resolved: {
      cls: 'bg-success-container/80 text-on-success-container border-success/40',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    'Approved & Routed': {
      cls: 'bg-success-container/80 text-on-success-container border-success/40',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    Overridden: {
      cls: 'bg-warning-container/80 text-on-warning-container border-warning/40',
      icon: <AlertCircle className="w-3 h-3" />,
    },
    'Info Requested': {
      cls: 'bg-dark-secondary-container/80 text-dark-on-secondary-container border-cyan-highlight/30',
      icon: <Clock className="w-3 h-3" />,
    },
  };

  const { cls, icon } = map[status];

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-xs font-medium whitespace-nowrap ${cls}`}>
      {icon}
      {status}
    </span>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const map: Record<VerificationStatus, { cls: string; icon: JSX.Element }> = {
    Verified: {
      cls: 'bg-success-container/70 text-on-success-container border-success/40',
      icon: <CheckCircle2 className="w-3 h-3" />,
    },
    'Awaiting Approval': {
      cls: 'bg-warning-container/70 text-on-warning-container border-warning/40',
      icon: <Clock className="w-3 h-3" />,
    },
    Unverified: {
      cls: 'bg-dark-surface-container-high text-dark-on-surface-variant border-dark-outline-variant',
      icon: <AlertCircle className="w-3 h-3" />,
    },
    Outdated: {
      cls: 'bg-critical-container/70 text-on-critical-container border-critical/40',
      icon: <XCircle className="w-3 h-3" />,
    },
  };

  const { cls, icon } = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-xs border text-xs font-medium ${cls}`}>
      {icon}
      {status}
    </span>
  );
}

export function ConfidenceIndicator({ value }: { value: number }) {
  const barColor = value >= 85 ? 'bg-cyan-highlight' : value >= 75 ? 'bg-warning' : 'bg-critical';
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-3 h-1 rounded-full ${barColor}`} />
      <span className="font-mono text-xs text-dark-secondary tabular-nums">{value}%</span>
    </div>
  );
}

import { useState } from 'react';
import { Activity, History, Server, Settings } from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useOpsGuard } from '../context/OpsGuardContext';
import { DEPARTMENT_WORKLOAD_DATA, REQUEST_VOLUME_DATA } from '../data/demoData';
import { DemoBadge } from '../components/Badges';

export function AnalyticsPage() {
  return (
    <div className="flex flex-col gap-5 max-w-[1440px] mx-auto">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-dark-on-surface">Operational Analytics</h1>
        <DemoBadge label="SYNTHETIC DEMO DATA" />
      </div>
      <p className="text-sm text-dark-on-surface-variant -mt-3">
        Extended demonstration charts for request volume and department queue distribution.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <h2 className="text-sm font-semibold text-dark-on-surface mb-4">
            7-Day Request Volume (Demo)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={REQUEST_VOLUME_DATA}>
                <XAxis dataKey="day" stroke="#A6B0CA" fontSize={12} />
                <YAxis stroke="#A6B0CA" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1A2133',
                    borderColor: '#2A334B',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {REQUEST_VOLUME_DATA.map((d) => (
                    <Cell key={d.day} fill={d.highlight ? '#7C3AED' : '#2B334A'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-md bg-dark-surface-container-low border border-dark-outline-variant">
          <h2 className="text-sm font-semibold text-dark-on-surface mb-4">
            Open Cases by Department (Demo)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEPARTMENT_WORKLOAD_DATA} layout="vertical">
                <XAxis type="number" stroke="#A6B0CA" fontSize={12} />
                <YAxis dataKey="name" type="category" width={130} stroke="#A6B0CA" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1A2133',
                    borderColor: '#2A334B',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {DEPARTMENT_WORKLOAD_DATA.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuditHistoryPage() {
  const { auditLog } = useOpsGuard();

  return (
    <div className="flex flex-col gap-5 max-w-[1440px] mx-auto">
      <div className="flex items-center gap-3">
        <History className="w-5 h-5 text-dark-secondary" />
        <h1 className="text-2xl font-semibold text-dark-on-surface">Audit History</h1>
        <DemoBadge label="SESSION DEMO LOG" />
      </div>
      <p className="text-sm text-dark-on-surface-variant -mt-3">
        Persisted audit trail of operator sign-offs, overrides, priority/department updates, and bulk actions.
      </p>

      <div className="rounded-md bg-dark-surface-container-low border border-dark-outline-variant overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-dark-outline-variant bg-dark-surface-container/60 text-[11px] font-medium text-dark-on-surface-variant">
              <th className="py-2.5 px-4">Audit ID</th>
              <th className="py-2.5 px-4">Timestamp</th>
              <th className="py-2.5 px-4">Ticket / Target</th>
              <th className="py-2.5 px-4">Action</th>
              <th className="py-2.5 px-4">Actor</th>
              <th className="py-2.5 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-outline-variant/60">
            {auditLog.map((entry) => (
              <tr key={entry.id} className="hover:bg-dark-surface-container/40">
                <td className="py-3 px-4 font-mono text-dark-on-surface-variant">{entry.id}</td>
                <td className="py-3 px-4 font-mono text-dark-on-surface-variant">
                  {entry.timestamp}
                </td>
                <td className="py-3 px-4 font-mono text-dark-secondary">{entry.ticketId}</td>
                <td className="py-3 px-4 font-medium text-dark-on-surface">{entry.action}</td>
                <td className="py-3 px-4 text-dark-on-surface-variant">{entry.actor}</td>
                <td className="py-3 px-4 text-dark-on-surface">{entry.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const [healthStatus, setHealthStatus] = useState<string>('Not checked yet');
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  const checkBackend = async () => {
    setHealthStatus('Checking...');
    try {
      const res = await fetch(`${apiBase}/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setHealthStatus(`Connected — ${data.status} (${data.environment})`);
    } catch {
      setHealthStatus('Backend offline or unreachable at ' + apiBase);
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-[960px] mx-auto">
      <div className="flex items-center gap-3">
        <Settings className="w-5 h-5 text-dark-secondary" />
        <h1 className="text-2xl font-semibold text-dark-on-surface">Platform Settings</h1>
        <DemoBadge label="DEMO ENVIRONMENT" />
      </div>

      <div className="p-5 rounded-md bg-dark-surface-container-low border border-dark-outline-variant flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Server className="w-4 h-4 text-dark-primary" />
            <div>
              <h2 className="text-sm font-semibold text-dark-on-surface">
                FastAPI Backend Connection
              </h2>
              <p className="text-xs text-dark-on-surface-variant font-mono">{apiBase}/health</p>
            </div>
          </div>
          <button
            type="button"
            onClick={checkBackend}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-electric-violet text-on-electric-violet text-xs font-medium hover:bg-electric-violet/90"
          >
            <Activity className="w-3.5 h-3.5" />
            Test Health Endpoint
          </button>
        </div>
        <div className="px-3 py-2 rounded-sm bg-dark-surface-container border border-dark-outline-variant text-xs font-mono text-dark-secondary">
          Status: {healthStatus}
        </div>
        <p className="text-xs text-dark-on-surface-variant">
          Note: Tickets, department assignments, policies, and audit logs are persisted in SQLite
          using synthetic demonstration data. Live AI inference and user authentication are not
          connected.
        </p>
      </div>
    </div>
  );
}

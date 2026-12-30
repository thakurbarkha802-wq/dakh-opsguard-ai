import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpenCheck,
  ChevronRight,
  History,
  Layers,
  LayoutDashboard,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useOpsGuard } from '../context/OpsGuardContext';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Operational Intelligence',
  '/triage-queue': 'Triage Queue',
  '/ai-intelligence': 'AI Intelligence',
  '/policy-library': 'Policy Library',
  '/analytics': 'Analytics',
  '/audit-history': 'Audit History',
  '/settings': 'Settings',
};

export function AppShell() {
  const { pathname } = useLocation();
  const { tickets, globalSearch, setGlobalSearch, auditLog, loading, apiError, refreshAll } =
    useOpsGuard();
  const [showNotifications, setShowNotifications] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const awaitingCount = tickets.filter(
    (t) => t.status === 'Human Review' || t.status === 'Awaiting Sign-off'
  ).length;
  const displayQueueBadge = 20 + awaitingCount; // Mirrors 24 in Stitch reference and reacts to sign-offs

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentTitle = ROUTE_TITLES[pathname] ?? 'Operational Intelligence';

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/triage-queue', label: 'Triage Queue', icon: Layers, badge: displayQueueBadge },
    { to: '/ai-intelligence', label: 'AI Intelligence', icon: Sparkles },
    { to: '/policy-library', label: 'Policy Library', icon: BookOpenCheck },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/audit-history', label: 'Audit History', icon: History },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-dark-surface text-dark-on-surface">
      {/* LEFT SIDEBAR */}
      <aside className="w-56 shrink-0 bg-dark-surface-container-low border-r border-dark-outline-variant flex flex-col justify-between">
        <div className="flex flex-col gap-6 p-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-8 h-8 rounded-sm bg-electric-violet flex items-center justify-center shrink-0 shadow-sm shadow-electric-violet/30">
              <ShieldCheck className="w-4 h-4 text-on-electric-violet" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-dark-on-surface leading-tight">
                DAKH OpsGuard
              </span>
              <span className="text-xs font-medium text-dark-secondary">AI Platform</span>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Main navigation" className="flex flex-col gap-1">
            {navItems.map(({ to, label, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2 rounded-sm text-[13px] font-medium transition-colors duration-100 ${
                    isActive
                      ? 'bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant'
                      : 'text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 ${isActive ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`}
                      />
                      <span>{label}</span>
                    </span>
                    {badge !== undefined ? (
                      <span className="inline-flex items-center justify-center min-w-5 px-1.5 py-0.5 rounded-xs bg-dark-primary-container text-dark-on-primary-container text-[11px] font-medium tabular-nums">
                        {badge}
                      </span>
                    ) : isActive ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-electric-violet" />
                    ) : null}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-dark-outline-variant flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-dark-on-surface-variant font-medium">Triage Engine</span>
            <span className="inline-flex items-center gap-1.5 text-on-success-container font-medium">
              <span className="w-2 h-2 rounded-full bg-success" />
              Nominal
            </span>
          </div>
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xs bg-dark-surface-container border border-dark-outline-variant text-[11px]">
            <span className="text-dark-on-surface-variant">Environment</span>
            <span className="font-mono font-semibold text-dark-secondary tracking-wider">
              DEMO DATA
            </span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT SHELL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP HEADER BAR */}
        <header className="h-14 shrink-0 border-b border-dark-outline-variant bg-dark-surface-container-low/70 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-dark-on-surface-variant">
            <span>DAKH OpsGuard AI</span>
            <ChevronRight className="w-3.5 h-3.5 text-dark-outline" />
            <span>Operations</span>
            <ChevronRight className="w-3.5 h-3.5 text-dark-outline" />
            <span className="text-dark-on-surface font-medium">{currentTitle}</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Search */}
            <div className="relative hidden md:flex items-center">
              <Search className="w-3.5 h-3.5 text-dark-outline absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search tickets, policies..."
                className="w-64 bg-dark-surface-container border border-dark-outline-variant rounded-sm pl-8 pr-10 py-1.5 text-xs text-dark-on-surface placeholder:text-dark-outline focus:outline-none focus:border-electric-violet"
              />
              <kbd className="absolute right-2 px-1.5 py-0.5 text-[10px] font-mono text-dark-outline bg-dark-surface-container-high rounded border border-dark-outline-variant">
                ⌘K
              </kbd>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((s) => !s)}
                aria-label="Notifications"
                className="w-8 h-8 rounded-sm bg-dark-surface-container border border-dark-outline-variant flex items-center justify-center text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors relative"
              >
                <Bell className="w-4 h-4" />
                <span className="w-1.5 h-1.5 rounded-full bg-electric-violet absolute top-1.5 right-1.5" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-dark-surface-container border border-dark-outline-variant rounded-md shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-dark-on-surface">
                      Recent Activity (Demo)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="text-[11px] text-dark-secondary hover:underline"
                    >
                      Close
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
                    {auditLog.slice(0, 4).map((entry) => (
                      <div
                        key={entry.id}
                        className="p-2 rounded-xs bg-dark-surface-container-low border border-dark-outline-variant/60 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-dark-secondary">{entry.ticketId}</span>
                          <span className="text-[10px] text-dark-outline">{entry.action}</span>
                        </div>
                        <p className="text-[11px] text-dark-on-surface-variant mt-0.5 line-clamp-2">
                          {entry.details}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-dark-outline-variant">
              <div className="w-7 h-7 rounded-full bg-electric-violet/30 border border-electric-violet/50 flex items-center justify-center text-[11px] font-semibold text-dark-primary">
                EV
              </div>
              <div className="hidden sm:flex flex-col leading-tight">
                <span className="text-xs font-medium text-dark-on-surface">Elena Vance</span>
                <span className="text-[11px] text-dark-secondary">Ops Lead</span>
              </div>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 p-6 overflow-x-hidden">
          {apiError && (
            <div className="mb-4 px-4 py-2.5 rounded-sm bg-critical-container/70 border border-critical/50 text-xs text-on-critical-container flex items-center justify-between gap-3">
              <span>{apiError}</span>
              <button
                type="button"
                onClick={() => void refreshAll()}
                className="px-2.5 py-1 rounded-xs bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-high"
              >
                Retry
              </button>
            </div>
          )}
          {loading && tickets.length === 0 ? (
            <div className="text-xs text-dark-on-surface-variant py-12 text-center">
              Loading synthetic demo workspace from SQLite backend...
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}

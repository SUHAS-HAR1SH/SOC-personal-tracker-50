import { useAuth } from '../context/AuthContext';
import { useSoc50 } from '../context/Soc50Context';
import { NavTab } from '../types/soc50';

export function MobileTopBar() {
  const { user, signInWithGoogle } = useAuth();
  const { state, readinessPct, isSyncing, setActiveTab } = useSoc50();

  return (
    <header className="lg:hidden sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm min-w-0">
        <div className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            shield_lock
          </span>
        </div>
        <div className="min-w-0">
          <div className="font-headline text-title-md text-light-on-surface leading-tight">
            SOC50
          </div>
          <div className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums truncate">
            DAY {String(state.activeDay).padStart(2, '0')} · {readinessPct}% READY
          </div>
        </div>
      </div>

      <div className="flex items-center gap-gutter-xs shrink-0">
        <span
          role="status"
          className="inline-flex items-center gap-gutter-xs bg-xp-container text-on-xp-container px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            bolt
          </span>
          <span>{state.xp.toLocaleString()}</span>
        </span>
        {user ? (
          <button
            type="button"
            onClick={() => setActiveTab('vault')}
            aria-label="Google Account Synced — open Account & Vault"
            className="inline-flex items-center gap-gutter-xs bg-success-container text-on-success-container px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              {isSyncing ? 'sync' : 'cloud_done'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              login
            </span>
            <span>Sign in</span>
          </button>
        )}
      </div>
    </header>
  );
}

const MOBILE_TABS: { id: NavTab; label: string; icon: string }[] = [
  { id: 'mission', label: 'Mission', icon: 'target' },
  { id: 'skills', label: 'Skills', icon: 'terminal' },
  { id: 'mentor', label: 'Mentor', icon: 'forum' },
  { id: 'jobs', label: 'Jobs', icon: 'work_history' },
  { id: 'vault', label: 'Vault', icon: 'library_books' },
];

export function MobileBottomNav() {
  const { activeTab, setActiveTab } = useSoc50();

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden sticky bottom-0 z-20 bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-xs py-gutter-xs grid grid-cols-5 gap-gutter-xs"
    >
      {MOBILE_TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              isActive
                ? 'bg-light-secondary-container text-light-on-secondary-container'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {tab.icon}
            </span>
            <span className="font-label text-[11px] leading-tight font-semibold mt-0.5 whitespace-nowrap">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

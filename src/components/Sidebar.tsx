import { useAuth } from '../context/AuthContext';
import { useSoc50 } from '../context/Soc50Context';
import { NavTab } from '../types/soc50';

interface NavItem {
  id: NavTab;
  label: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'mission', label: "Today's Mission", icon: 'target' },
  { id: 'skills', label: 'Skills & 5 Projects', icon: 'terminal' },
  { id: 'jobs', label: 'Job Mode (40+)', icon: 'work_history' },
  { id: 'review', label: 'Sunday Review', icon: 'fact_check' },
  { id: 'mentor', label: 'SOC Mentor AI', icon: 'forum' },
  { id: 'vault', label: 'Resource Vault', icon: 'library_books' },
];

export function Sidebar() {
  const { user, authLoading, authError, signInWithGoogle, signOutUser } = useAuth();
  const { state, activeTab, setActiveTab, syncNow, isSyncing } = useSoc50();

  return (
    <aside className="hidden lg:flex w-60 shrink-0 min-h-screen bg-light-surface-container-low border-r border-light-outline-variant flex-col justify-between p-gutter-md sticky top-0 self-start">
      <div className="flex flex-col gap-gutter-lg">
        {/* Brand Header */}
        <div className="flex items-center gap-gutter-sm px-gutter-sm pt-gutter-xs">
          <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              shield_lock
            </span>
          </div>
          <div className="min-w-0">
            <div className="font-headline text-title-lg text-light-on-surface tracking-tight leading-tight">
              SOC50
            </div>
            <div className="font-mono text-mono-sm text-light-on-surface-variant truncate">
              L1 REGULATOR
            </div>
          </div>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Primary navigation" className="flex flex-col gap-gutter-xs">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full text-left flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  isActive
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-title-lg shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Google Account Cloud Sync Card */}
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <span className="font-label text-label-sm text-light-on-surface-variant">Cloud Sync</span>
          <span
            role="status"
            className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
              user
                ? 'bg-success-container text-on-success-container'
                : 'bg-light-surface-container-high text-light-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              {isSyncing ? 'sync' : user ? 'cloud_done' : 'cloud_off'}
            </span>
            <span>{isSyncing ? 'Syncing' : user ? 'Synced' : 'Local'}</span>
          </span>
        </div>

        {user ? (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('vault')}
              className="flex items-center gap-gutter-sm text-left rounded hover:bg-light-surface-container-low p-1 -m-1 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              title="Manage account profile and data backup"
            >
              <div className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-sm shrink-0">
                {state.profile.initials}
              </div>
              <div className="min-w-0">
                <div className="font-label text-label-sm text-light-on-surface truncate">
                  {user.email || state.profile.email}
                </div>
                <div className="font-mono text-mono-sm text-light-outline tabular-nums truncate">
                  {state.profile.lastSyncedLabel}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => void syncNow()}
                disabled={isSyncing}
                className="flex-1 inline-flex items-center justify-center gap-gutter-xs bg-light-surface-container-low text-light-on-surface border border-light-outline-variant px-gutter-sm py-gutter-xs rounded font-label text-label-sm hover:bg-light-surface-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary disabled:opacity-70"
              >
                <span
                  className={`material-symbols-outlined text-body-md ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                >
                  sync
                </span>
                <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex items-center justify-center bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant p-1.5 rounded hover:text-light-error hover:border-light-error transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  logout
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="font-body text-label-sm text-light-on-surface-variant">
              Sign in with Google to save your 50-day progress &amp; chat threads across devices.
            </p>
            <button
              type="button"
              disabled={authLoading}
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-sm py-gutter-xs rounded font-label text-label-sm hover:bg-light-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                login
              </span>
              <span>{authLoading ? 'Loading...' : 'Sign in with Google'}</span>
            </button>
            {authError && (
              <p className="font-body text-label-sm text-light-error">{authError}</p>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

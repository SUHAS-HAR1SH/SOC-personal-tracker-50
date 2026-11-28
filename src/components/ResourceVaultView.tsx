import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSoc50 } from '../context/Soc50Context';
import { RESOURCE_VAULT } from '../data/curriculum';

type CategoryFilter =
  | 'All'
  | 'Windows & Sysmon'
  | 'Network & Wireshark'
  | 'Linux & CLI'
  | 'SOC Frameworks';

export function ResourceVaultView() {
  const { user, signInWithGoogle, signOutUser, authError } = useAuth();
  const {
    state,
    setActiveTab,
    updateProfile,
    syncNow,
    isSyncing,
    exportStateJson,
    importStateJson,
    resetAllProgress,
  } = useSoc50();

  const [category, setCategory] = useState<CategoryFilter>('All');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [profileName, setProfileName] = useState(state.profile.name);
  const [profileEmail, setProfileEmail] = useState(state.profile.email);
  const [profileSaved, setProfileSaved] = useState(false);

  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const filteredResources = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RESOURCE_VAULT.filter((item) => {
      const catMatch = category === 'All' || item.category === category;
      const qMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.snippet.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [category, search]);

  const handleCopySnippet = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(profileName, profileEmail);
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleDownloadBackup = () => {
    const json = exportStateJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `soc50-backup-day${state.activeDay}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importStateJson(String(reader.result || ''));
      setImportStatus(ok ? 'Backup restored successfully.' : 'Invalid SOC50 backup JSON file.');
      window.setTimeout(() => setImportStatus(null), 3000);
    };
    reader.readAsText(file);
  };

  const categories: CategoryFilter[] = [
    'All',
    'Windows & Sysmon',
    'Network & Wireshark',
    'Linux & CLI',
    'SOC Frameworks',
  ];

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
      {/* Left Column (7 cols): SOC L1 Cheat Sheets */}
      <div className="lg:col-span-7 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  SOC L1 Field Cheat Sheets
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Copy-ready Event IDs, Wireshark filters, and triage commands.
                </p>
              </div>
              <span className="font-mono text-mono-sm text-light-primary bg-light-surface-variant px-gutter-sm py-gutter-xs rounded-full tabular-nums">
                {filteredResources.length} Cards
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-gutter-sm">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Event IDs, sysmon, grep, dns..."
                aria-label="Search cheat sheets"
                className="flex-1 rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-gutter-xs" role="tablist" aria-label="Resource categories">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat)}
                    className={`px-gutter-sm py-gutter-xs rounded font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                      active
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </header>

          {filteredResources.length === 0 ? (
            <div className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low text-body-md text-light-on-surface-variant">
              No cheat sheets match &ldquo;{search}&rdquo;. Clear search to view all resources.
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {filteredResources.map((item) => (
                <div
                  key={item.id}
                  className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
                    <div>
                      <div className="font-mono text-mono-sm text-light-primary">
                        {item.category}
                      </div>
                      <h3 className="font-title text-title-md text-light-on-surface">
                        {item.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopySnippet(item.id, item.snippet)}
                      className="inline-flex items-center gap-gutter-xs bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface px-gutter-sm py-gutter-xs rounded font-label text-label-sm hover:border-light-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        {copiedId === item.id ? 'check' : 'content_copy'}
                      </span>
                      <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {item.summary}
                  </p>

                  <pre className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-sm font-mono text-mono-sm text-light-on-surface overflow-x-auto whitespace-pre-wrap break-words">
                    {item.snippet}
                  </pre>

                  <div className="font-mono text-mono-sm text-light-outline">{item.reference}</div>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>

      {/* Right Column (5 cols): Cloud Sync & Account Profile + Backup Controls */}
      <div className="lg:col-span-5 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* Account & Sync Settings */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Account &amp; Sync
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {user
                  ? `Signed in as ${user.email || state.profile.email} · ${state.profile.lastSyncedLabel}`
                  : 'Sign in with Google to sync your 50-day progress & chat history across devices.'}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${
                user
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-light-surface-container-high text-light-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                {user ? 'cloud_done' : 'cloud_off'}
              </span>
              <span>{user ? 'Synced' : 'Local'}</span>
            </span>
          </header>

          {!user ? (
            <div className="flex flex-col gap-gutter-sm">
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  login
                </span>
                <span>Sign in with Google</span>
              </button>
              {authError && (
                <p className="font-body text-body-md text-light-error">{authError}</p>
              )}
            </div>
          ) : (
            <form onSubmit={handleProfileSave} className="flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="profile-name" className="font-label text-label-sm text-light-on-surface">
                  Operator Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="profile-email" className="font-label text-label-sm text-light-on-surface">
                  Account Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={user.email || profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm pt-1">
                <button
                  type="submit"
                  className="bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  {profileSaved ? 'Profile Updated' : 'Save Profile'}
                </button>
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-gutter-xs bg-light-surface-container-low text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  <span
                    className={`material-symbols-outlined text-title-lg ${isSyncing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  >
                    sync
                  </span>
                  <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-gutter-xs bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:text-light-error hover:border-light-error transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    logout
                  </span>
                  <span>Sign Out</span>
                </button>
              </div>
            </form>
          )}

          <div className="lg:hidden pt-gutter-sm border-t border-light-outline-variant">
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-surface-container-low text-light-primary border border-light-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                fact_check
              </span>
              <span>Go to Sunday Review</span>
            </button>
          </div>
        </article>

        {/* Export / Import / Reset Card */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Portable Backup
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Export your 50-day logs, skills, projects, and job tracker as JSON.
            </p>
          </header>

          <div className="flex flex-wrap gap-gutter-sm">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-gutter-xs bg-light-surface-container-low text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:border-light-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                download
              </span>
              <span>Export JSON</span>
            </button>

            <label className="inline-flex items-center gap-gutter-xs bg-light-surface-container-low text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:border-light-primary transition-colors duration-state-change cursor-pointer">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                upload
              </span>
              <span>Import JSON</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleFileImport}
                className="sr-only"
              />
            </label>
          </div>

          {importStatus && (
            <div className="font-label text-label-sm text-light-primary">{importStatus}</div>
          )}

          <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-light-on-surface-variant">
              Restore default Day 08 state
            </span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant text-light-error font-label text-label-sm hover:bg-light-error-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                Reset Tracker
              </button>
            ) : (
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                  }}
                  className="px-gutter-sm py-gutter-xs rounded bg-light-error text-light-on-error font-label text-label-sm"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant font-label text-label-sm text-light-on-surface"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}

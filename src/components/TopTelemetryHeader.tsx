import { useSoc50 } from '../context/Soc50Context';
import { getRankInfo } from '../data/curriculum';

const HEADER_META = {
  mission: {
    title: "Today's Mission & 50-Day Tracker",
    subtitle: 'Goal: Application-ready for SOC Analyst L1 roles · Tick every box, log every output.',
  },
  skills: {
    title: 'Habit Customization & Skill Tree',
    subtitle: 'Unlock Learned, Lab, and Out-Loud gates across 18 SOC skills and tune your daily habit rules.',
  },
  jobs: {
    title: 'Job Mode (40+ Applications)',
    subtitle: 'Track SOC L1 applications, refine resume & LinkedIn deliverables, and rehearse triage answers.',
  },
  review: {
    title: 'Sunday Review & Blocker Log',
    subtitle: 'Weekly cadence check-in: audit hours logged, resolve 30-min blockers, and set next week priorities.',
  },
  mentor: {
    title: 'SOC Mentor AI & Interview Coach',
    subtitle: 'Multi-turn Gemini assistant tuned for SOC Analyst L1 labs, alert triage drills, and mock interviews.',
  },
  vault: {
    title: 'Resource Vault & Cloud Sync',
    subtitle: 'Quick-reference SOC L1 cheat sheets, CLI one-liners, and account sync / backup controls.',
  },
} as const;

export function TopTelemetryHeader() {
  const { state, activeTab, readinessPct, masteryPct, streakDays } = useSoc50();
  const rank = getRankInfo(state.xp);
  const meta = HEADER_META[activeTab];

  const rightBadge = (() => {
    if (activeTab === 'skills') {
      return { icon: 'account_tree', text: `${masteryPct}% Mastery` };
    }
    if (activeTab === 'jobs') {
      return { icon: 'work_history', text: `${state.jobs.length} / 40 Apps` };
    }
    if (activeTab === 'mentor') {
      return { icon: 'forum', text: `Day ${String(state.activeDay).padStart(2, '0')} Context` };
    }
    return { icon: 'verified_user', text: `${readinessPct}% Ready` };
  })();

  return (
    <header className="hidden lg:flex sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-gutter-lg py-gutter-md flex-wrap items-center justify-between gap-gutter-md">
      <div className="min-w-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
          {meta.title}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">{meta.subtitle}</p>
      </div>

      {/* RPG & Regulator Telemetry Strip */}
      <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
        {/* Rank & XP Progress */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-xs flex items-center gap-gutter-md">
          <div>
            <div className="flex items-center gap-gutter-xs">
              <span className="font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                LVL {rank.level} · {rank.title}
              </span>
              <span
                role="status"
                className="inline-flex items-center gap-gutter-xs bg-xp-container text-on-xp-container px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  bolt
                </span>
                <span>{state.xp.toLocaleString()} XP</span>
              </span>
            </div>
            <div className="w-40 h-1.5 bg-light-surface-container-high rounded-full mt-gutter-xs overflow-hidden">
              <div
                className="h-full bg-xp rounded-full transition-all duration-surface-enter"
                style={{ width: `${rank.progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Streak Counter */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-sm flex items-center gap-gutter-xs">
          <span
            className="material-symbols-outlined material-symbols-filled text-xp text-title-lg"
            aria-hidden="true"
          >
            local_fire_department
          </span>
          <div className="font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
            {streakDays}d Streak
          </div>
        </div>

        {/* Readiness / Mastery / Apps % */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-sm flex items-center gap-gutter-xs">
          <span
            className="material-symbols-outlined text-light-primary text-title-lg"
            aria-hidden="true"
          >
            {rightBadge.icon}
          </span>
          <div className="font-mono text-mono-md text-light-primary tabular-nums whitespace-nowrap">
            {rightBadge.text}
          </div>
        </div>
      </div>
    </header>
  );
}

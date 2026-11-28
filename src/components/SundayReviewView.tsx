import React, { useMemo, useState } from 'react';
import { useSoc50 } from '../context/Soc50Context';

const WEEKS = [
  { week: 1, label: 'Week 1 · Days 1–7 (Foundations)' },
  { week: 2, label: 'Week 2 · Days 8–14 (Sysmon & SIEM)' },
  { week: 3, label: 'Week 3 · Days 15–21 (Phishing & IR)' },
  { week: 4, label: 'Week 4 · Days 22–28 (First Apps & Proj 1–2)' },
  { week: 5, label: 'Week 5 · Days 29–35 (Projects 3–5)' },
  { week: 6, label: 'Week 6 · Days 36–42 (Portfolio & Sprint)' },
  { week: 7, label: 'Week 7 · Days 43–50 (Job Mode & Launch)' },
];

export function SundayReviewView() {
  const { state, saveWeeklyReview } = useSoc50();

  const totalHoursLogged = useMemo(() => {
    return Object.values(state.dayLogs).reduce((acc, log) => acc + (log.hours || 0), 0);
  }, [state.dayLogs]);

  const [selectedWeek, setSelectedWeek] = useState<number>(2);
  const existing = state.weeklyReviews.find((r) => r.week === selectedWeek);

  const [wins, setWins] = useState<string>(existing?.wins ?? '');
  const [blocker, setBlocker] = useState<string>(existing?.blocker ?? '');
  const [nextPriority, setNextPriority] = useState<string>(existing?.nextPriority ?? '');
  const [savedToast, setSavedToast] = useState(false);

  const handleSelectWeek = (weekNum: number) => {
    setSelectedWeek(weekNum);
    const found = state.weeklyReviews.find((r) => r.week === weekNum);
    setWins(found?.wins ?? '');
    setBlocker(found?.blocker ?? '');
    setNextPriority(found?.nextPriority ?? '');
    setSavedToast(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const meta = WEEKS.find((w) => w.week === selectedWeek) ?? WEEKS[1];
    saveWeeklyReview({
      week: selectedWeek,
      label: meta.label,
      wins: wins.trim() || 'Completed scheduled blocks.',
      blocker: blocker.trim() || 'No unresolved 30-min blockers.',
      nextPriority: nextPriority.trim() || 'Continue daily mission cadence.',
      hoursLogged: totalHoursLogged,
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
      {/* Left Column (7 cols): Sunday Review Form */}
      <div className="lg:col-span-7 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Weekly Sunday Review
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Audit your 30-min blocker questions and lock next week&apos;s top focus (+100 XP).
              </p>
            </div>
            <span className="font-mono text-mono-sm text-on-xp-container bg-xp-container px-gutter-sm py-gutter-xs rounded-full shrink-0">
              +100 XP
            </span>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="review-week" className="font-label text-label-sm text-light-on-surface">
                Select Review Week
              </label>
              <select
                id="review-week"
                value={selectedWeek}
                onChange={(e) => handleSelectWeek(Number(e.target.value))}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                {WEEKS.map((w) => (
                  <option key={w.week} value={w.week}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="review-wins" className="font-label text-label-sm text-light-on-surface">
                1. Concrete Outputs &amp; Wins This Week
              </label>
              <textarea
                id="review-wins"
                rows={3}
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                placeholder="List labs completed, screenshots saved, or skills spoken out loud..."
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="review-blocker" className="font-label text-label-sm text-light-on-surface">
                2. Unresolved 30-Min Blocker Questions
              </label>
              <textarea
                id="review-blocker"
                rows={3}
                value={blocker}
                onChange={(e) => setBlocker(e.target.value)}
                placeholder="Any concept, VM config, or SIEM query where you hit the 30-minute rule..."
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="review-next" className="font-label text-label-sm text-light-on-surface">
                3. Next Week&apos;s Non-Negotiable Priority
              </label>
              <textarea
                id="review-next"
                rows={2}
                value={nextPriority}
                onChange={(e) => setNextPriority(e.target.value)}
                placeholder="What is the single milestone you will clear before next Sunday?"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                Total logged to date: {totalHoursLogged.toFixed(1)} hrs
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  {savedToast ? 'verified' : 'fact_check'}
                </span>
                <span>{savedToast ? 'Review Saved' : 'Save Sunday Review'}</span>
              </button>
            </div>
          </form>
        </article>
      </div>

      {/* Right Column (5 cols): Telemetry Rollup & Past Review Ledger */}
      <div className="lg:col-span-5 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* Metrics Summary */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg grid grid-cols-2 gap-gutter-sm">
          <div className="bg-light-surface-container-low rounded p-gutter-md border border-light-outline-variant">
            <div className="font-label text-label-sm text-light-on-surface-variant">
              Hours Logged
            </div>
            <div className="font-mono text-headline-md text-light-primary tabular-nums mt-1">
              {totalHoursLogged.toFixed(1)}h
            </div>
          </div>
          <div className="bg-light-surface-container-low rounded p-gutter-md border border-light-outline-variant">
            <div className="font-label text-label-sm text-light-on-surface-variant">
              Reviews Filed
            </div>
            <div className="font-mono text-headline-md text-light-on-surface tabular-nums mt-1">
              {state.weeklyReviews.length} / 7
            </div>
          </div>
        </article>

        {/* Archive */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Review Archive
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {state.weeklyReviews.length} Entries
            </span>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {state.weeklyReviews.map((rev) => (
              <div
                key={rev.week}
                className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-title text-title-md text-light-on-surface">
                    {rev.label}
                  </span>
                  <span className="font-mono text-mono-sm text-light-outline tabular-nums">
                    {rev.savedAt}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface">
                  <strong className="font-semibold">Wins:</strong> {rev.wins}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  <strong className="font-semibold text-light-tertiary">Blocker:</strong>{' '}
                  {rev.blocker}
                </p>
                <p className="font-body text-body-md text-light-primary">
                  <strong className="font-semibold">Next:</strong> {rev.nextPriority}
                </p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}

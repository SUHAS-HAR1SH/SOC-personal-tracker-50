import { useEffect, useState } from 'react';
import { useSoc50 } from '../context/Soc50Context';
import { MILESTONE_DAYS, MISSIONS, OPERATING_RULES, getRankInfo } from '../data/curriculum';

export function DailyMissionView() {
  const {
    state,
    setActiveTab,
    askMentorWithPrompt,
    selectDay,
    saveDayLog,
    toggleCompleteDay,
    toggleHabitToday,
    stuckSeconds,
    stuckRunning,
    toggleStuckTimer,
    resetStuckTimer,
    readinessPct,
    streakDays,
    nextBossDay,
  } = useSoc50();

  const mission = MISSIONS.find((m) => m.day === state.activeDay) ?? MISSIONS[7];
  const isCompleted = state.completedDays.includes(state.activeDay);
  const currentLog = state.dayLogs[state.activeDay] ?? {
    hours: mission.targetHours,
    notes: '',
  };

  const [hoursInput, setHoursInput] = useState<string>(String(currentLog.hours));
  const [notesInput, setNotesInput] = useState<string>(currentLog.notes);
  const [saveFeedback, setSaveFeedback] = useState<boolean>(false);

  // Sync local draft inputs when user switches activeDay
  useEffect(() => {
    const log = state.dayLogs[state.activeDay] ?? {
      hours: mission.targetHours,
      notes: '',
    };
    setHoursInput(String(log.hours));
    setNotesInput(log.notes);
    setSaveFeedback(false);
  }, [state.activeDay, state.dayLogs, mission.targetHours]);

  const activeHabits = state.habits.filter((h) => h.active);
  const doneHabitsCount = activeHabits.filter((h) =>
    state.completedHabitsToday.includes(h.id)
  ).length;

  const rank = getRankInfo(state.xp);

  const stuckMinutes = String(Math.floor(stuckSeconds / 60)).padStart(2, '0');
  const stuckRemSeconds = String(stuckSeconds % 60).padStart(2, '0');
  const stuckStatusText =
    stuckSeconds === 0
      ? '00:00 · Log question & move on'
      : stuckSeconds === 1800 && !stuckRunning
      ? '30:00 ready'
      : `${stuckMinutes}:${stuckRemSeconds} left`;

  const handleSaveLog = () => {
    const parsedHours = Math.min(16, Math.max(0, Number.parseFloat(hoursInput) || 0));
    saveDayLog(state.activeDay, parsedHours, notesInput);
    setSaveFeedback(true);
    window.setTimeout(() => setSaveFeedback(false), 2000);
  };

  const handleCompleteDay = () => {
    const parsedHours = Math.min(16, Math.max(0, Number.parseFloat(hoursInput) || 0));
    saveDayLog(state.activeDay, parsedHours, notesInput);
    toggleCompleteDay(state.activeDay);
  };

  // Phase summaries
  const phases = [
    { id: 1, code: 'P1: FOUNDATIONS', range: 'Days 1–10', start: 1, end: 10 },
    { id: 2, code: 'P2: CORE SOC', range: 'Days 11–25', start: 11, end: 25 },
    { id: 3, code: 'P3: 5 PROJECTS', range: 'Days 26–40', start: 26, end: 40 },
    { id: 4, code: 'P4: JOB MODE', range: 'Days 41–50', start: 41, end: 50 },
  ].map((p) => {
    const total = p.end - p.start + 1;
    const done = state.completedDays.filter((d) => d >= p.start && d <= p.end).length;
    const pct = Math.round((done / total) * 100);
    return { ...p, pct, isCurrent: mission.phaseId === p.id };
  });

  const handleJumpToPhase = (start: number, end: number) => {
    for (let d = start; d <= end; d++) {
      if (!state.completedDays.includes(d)) {
        selectDay(d);
        return;
      }
    }
    selectDay(start);
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
      {/* Mobile RPG Status Strip (visible only below lg, matching Mobile_.html) */}
      <section className="lg:hidden bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span
            className="material-symbols-outlined material-symbols-filled text-xp text-headline-md"
            aria-hidden="true"
          >
            local_fire_department
          </span>
          <div>
            <div className="font-mono text-mono-md text-light-on-surface tabular-nums">
              {streakDays}-Day Streak
            </div>
            <div className="font-label text-label-sm text-light-on-surface-variant">
              LVL {rank.level} · {rank.title}
            </div>
          </div>
        </div>
        <span className="font-mono text-mono-sm text-light-primary bg-light-surface-variant px-gutter-sm py-gutter-xs rounded-full tabular-nums">
          {state.completedDays.length} / 50 Done
        </span>
      </section>

      {/* Left Column (7 cols): Active Daily Quest + Daily Habit Regulator */}
      <div className="lg:col-span-7 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* Active Daily Quest Card */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="inline-flex items-center bg-light-secondary-container text-light-on-secondary-container px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm">
                  {mission.phaseLabel}
                </span>
                {mission.milestone && (
                  <span className="inline-flex items-center gap-gutter-xs bg-xp-container text-on-xp-container px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm">
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      emoji_events
                    </span>
                    <span>MILESTONE</span>
                  </span>
                )}
              </div>
              <h2 className="font-headline text-display-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
                {mission.title}
              </h2>
            </div>

            <span className="inline-flex items-center gap-gutter-xs bg-xp-container text-on-xp-container px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums shrink-0">
              +{mission.xpReward} XP
            </span>
          </header>

          {/* Mission Brief & Proof Output */}
          <div className="bg-light-surface-container-low rounded p-gutter-md flex flex-col gap-gutter-sm border border-light-outline-variant">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Mission Objective &amp; Output
              </span>
              <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                Target: {mission.targetHours}h
              </span>
            </div>
            <p className="font-body text-body-md lg:text-body-lg text-light-on-surface text-pretty">
              {mission.desc}
            </p>
          </div>

          {/* 30-Min Stuck Rule Regulator + Hours Input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <div className="font-label text-label-sm text-light-on-surface">
                  30-Min Stuck Rule
                </div>
                <div className="font-mono text-mono-md text-light-tertiary tabular-nums truncate">
                  {stuckStatusText}
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs shrink-0">
                {(stuckRunning || stuckSeconds < 1800) && (
                  <button
                    type="button"
                    onClick={resetStuckTimer}
                    title="Reset 30-minute timer"
                    className="bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant px-2 py-gutter-xs rounded font-label text-label-sm hover:border-light-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleStuckTimer}
                  className="bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface px-gutter-sm py-gutter-xs rounded font-label text-label-sm hover:border-light-primary transition-colors duration-state-change whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  {stuckRunning ? 'Pause' : stuckSeconds < 1800 ? 'Resume 30m' : 'Start 30m'}
                </button>
              </div>
            </div>

            <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex items-center justify-between gap-gutter-sm">
              <label htmlFor="hours-input" className="font-label text-label-sm text-light-on-surface">
                Hours Logged
              </label>
              <input
                id="hours-input"
                type="number"
                step="0.5"
                min="0"
                max="16"
                value={hoursInput}
                onChange={(e) => setHoursInput(e.target.value)}
                className="w-20 rounded border border-light-outline-variant bg-light-surface-container-lowest px-2 py-1.5 font-mono text-mono-md text-right text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>
          </div>

          {/* Daily Reflection Log */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="reflection-notes"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              What I did, what I learned, what blocked me
            </label>
            <textarea
              id="reflection-notes"
              rows={3}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="Log your VM snapshot, Event ID findings, or any 30-minute blocker question..."
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <button
                type="button"
                onClick={handleSaveLog}
                className="inline-flex items-center gap-gutter-xs bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  {saveFeedback ? 'check' : 'save'}
                </span>
                <span>{saveFeedback ? 'Log Saved' : 'Save Log'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  askMentorWithPrompt(
                    `I'm working on ${mission.title}. Objective: ${mission.desc}\nCan you guide me through completing this block?`
                  )
                }
                className="inline-flex items-center gap-gutter-xs bg-light-surface-container-low text-light-primary border border-light-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:border-light-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  forum
                </span>
                <span>Ask Mentor</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCompleteDay}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                isCompleted
                  ? 'bg-success-container text-on-success-container border border-success hover:bg-light-surface-variant'
                  : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {isCompleted ? 'verified' : 'task_alt'}
              </span>
              <span>
                {isCompleted
                  ? `Day ${String(state.activeDay).padStart(2, '0')} Completed`
                  : `Complete Day ${String(state.activeDay).padStart(2, '0')}`}
              </span>
            </button>
          </footer>
        </article>

        {/* Daily Habit Regulator */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Daily Habit Regulator
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Non-negotiable daily disciplines · +25 XP each
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-primary bg-light-surface-variant px-gutter-sm py-gutter-xs rounded-full tabular-nums shrink-0">
              {doneHabitsCount} / {activeHabits.length} Done
            </span>
          </header>

          {activeHabits.length === 0 ? (
            <div className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low text-body-md text-light-on-surface-variant">
              All habits are paused. Enable or add habits in Skills &amp; 5 Projects.
            </div>
          ) : (
            <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <legend className="sr-only">Daily Habits</legend>
              {activeHabits.map((habit, index) => {
                const isChecked = state.completedHabitsToday.includes(habit.id);
                const isLastOdd =
                  activeHabits.length % 2 === 1 && index === activeHabits.length - 1;
                return (
                  <label
                    key={habit.id}
                    className={`flex items-center justify-between p-gutter-sm min-h-[44px] rounded border border-light-outline-variant bg-light-surface-container-low cursor-pointer hover:border-light-primary transition-colors duration-state-change ${
                      isLastOdd ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <span className="inline-flex items-center gap-gutter-sm min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleHabitToday(habit.id)}
                        className="w-5 h-5 rounded-sm border border-light-outline text-light-primary accent-[#005C55] focus:ring-light-primary shrink-0"
                      />
                      <span className="font-body text-body-md text-light-on-surface truncate">
                        {habit.name}
                      </span>
                    </span>
                    <span className="font-mono text-mono-sm text-on-xp-container shrink-0 ml-2">
                      +{habit.xp} XP
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}
        </article>
      </div>

      {/* Right Column (5 cols): 50-Day Mission Map + Operating Rules */}
      <div className="lg:col-span-5 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* 50-Day Interactive Grid */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                50-Day Mission Map
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Tap any day to inspect its task &amp; output
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-primary bg-light-surface-variant px-gutter-sm py-gutter-xs rounded-full tabular-nums shrink-0">
              {state.completedDays.length} / 50
            </span>
          </header>

          {/* Phase Legend */}
          <div className="flex flex-wrap items-center gap-gutter-sm text-label-sm font-label text-light-on-surface-variant">
            <span className="inline-flex items-center gap-gutter-xs">
              <span className="w-3 h-3 rounded-sm bg-light-primary inline-block" />
              Done
            </span>
            <span className="inline-flex items-center gap-gutter-xs">
              <span className="w-3 h-3 rounded-sm border-2 border-light-primary bg-light-secondary-container inline-block" />
              Active
            </span>
            <span className="inline-flex items-center gap-gutter-xs">
              <span className="w-3 h-3 rounded-sm bg-xp-container border border-xp inline-block" />
              Milestone
            </span>
          </div>

          {/* 50-Day Grid (10 columns x 5 rows) */}
          <div className="grid grid-cols-10 gap-gutter-xs" role="grid" aria-label="50-Day Mission Map">
            {MISSIONS.map((m) => {
              const isDone = state.completedDays.includes(m.day);
              const isActive = m.day === state.activeDay;
              const isMilestone = MILESTONE_DAYS.has(m.day);

              let cellStyle =
                'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary';
              if (isActive) {
                cellStyle =
                  'bg-light-secondary-container text-light-on-secondary-container border-2 border-light-primary font-bold';
              } else if (isDone) {
                cellStyle = 'bg-light-primary text-light-on-primary hover:bg-light-primary-container';
              } else if (isMilestone) {
                cellStyle =
                  'bg-xp-container text-on-xp-container border border-xp hover:bg-light-surface-container';
              }

              return (
                <button
                  key={m.day}
                  type="button"
                  onClick={() => selectDay(m.day)}
                  title={`${m.title}${isDone ? ' (Done)' : ''}`}
                  aria-label={`Day ${m.day}: ${m.title}${isDone ? ', completed' : ''}${
                    isActive ? ', selected' : ''
                  }`}
                  aria-pressed={isActive}
                  className={`h-8 rounded font-mono text-mono-sm tabular-nums select-none flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${cellStyle}`}
                >
                  {m.day}
                </button>
              );
            })}
          </div>

          {/* Phase Progress Summary */}
          <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            {phases.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleJumpToPhase(p.start, p.end)}
                className="text-left bg-light-surface-container-low hover:bg-light-surface-container rounded p-gutter-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <div
                  className={`font-mono text-mono-sm ${
                    p.isCurrent || p.pct > 0 ? 'text-light-primary' : 'text-light-on-surface-variant'
                  }`}
                >
                  {p.code}
                </div>
                <div className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                  {p.range} · {p.pct}%
                </div>
              </button>
            ))}
          </div>
        </article>

        {/* Next Milestone & Operating Rules */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Operating Rules
            </h2>
            <span className="font-mono text-mono-sm text-on-xp-container bg-xp-container px-gutter-sm py-gutter-xs rounded-full shrink-0 tabular-nums">
              {nextBossDay ? `Next Boss: Day ${nextBossDay}` : `${readinessPct}% Complete`}
            </span>
          </header>
          <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-light-on-surface-variant">
            {OPERATING_RULES.map((rule) => (
              <li key={rule.num} className="flex items-start gap-gutter-sm">
                <span className="font-mono text-mono-sm text-light-primary shrink-0 mt-0.5">
                  {rule.num}
                </span>
                <span>{rule.text}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setActiveTab('review')}
            className="lg:hidden mt-1 w-full inline-flex items-center justify-center gap-gutter-xs bg-light-surface-container-low text-light-primary border border-light-outline-variant px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:border-light-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              fact_check
            </span>
            <span>Open Sunday Review</span>
          </button>
        </article>
      </div>
    </div>
  );
}

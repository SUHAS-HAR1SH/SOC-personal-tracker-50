import React, { useMemo, useState } from 'react';
import { useSoc50 } from '../context/Soc50Context';
import { SkillBranch } from '../types/soc50';

type BranchFilter = 'all' | SkillBranch;

export function SkillsAndProjectsView() {
  const {
    state,
    toggleSkillGate,
    setSkillConfidence,
    toggleHabitActive,
    addCustomHabit,
    deleteHabit,
    toggleProjectStep,
    updateProjectRepoUrl,
  } = useSoc50();

  const [activeBranch, setActiveBranch] = useState<BranchFilter>('all');
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitTarget, setNewHabitTarget] = useState('');
  const [newHabitXp, setNewHabitXp] = useState<number>(25);

  const filteredSkills = useMemo(() => {
    return activeBranch === 'all'
      ? state.skills
      : state.skills.filter((s) => s.branch === activeBranch);
  }, [state.skills, activeBranch]);

  const weakestMustSkills = useMemo(() => {
    return [...state.skills]
      .filter((s) => s.priority === 'MUST')
      .sort((a, b) => a.conf - b.conf)
      .slice(0, 3);
  }, [state.skills]);

  const activeHabitsCount = state.habits.filter((h) => h.active).length;

  const totalProjectSteps = state.projects.reduce((acc, p) => acc + p.steps.length, 0);
  const doneProjectSteps = state.projects.reduce(
    (acc, p) => acc + p.steps.filter((st) => st.done).length,
    0
  );

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;
    addCustomHabit(newHabitName, newHabitTarget, newHabitXp);
    setNewHabitName('');
    setNewHabitTarget('');
    setNewHabitXp(25);
  };

  const branchTabs: { id: BranchFilter; label: string }[] = [
    { id: 'all', label: `All (${state.skills.length})` },
    { id: 'core', label: 'Networking & OS' },
    { id: 'soc', label: 'SOC & Triage' },
    { id: 'tools', label: 'Tooling' },
  ];

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
      {/* Left Column (7 cols): SOC Skill Tree + 5 Portfolio Projects */}
      <div className="lg:col-span-7 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* SOC L1 Skill Tree Card */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                SOC L1 Skill Tree
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Clear all 3 gates per node: Learned (+15 XP), Lab (+30 XP), Out Loud (+25 XP).
              </p>
            </div>
            <div
              className="flex flex-wrap items-center gap-gutter-xs"
              role="tablist"
              aria-label="Skill branch filter"
            >
              {branchTabs.map((tab) => {
                const isSelected = activeBranch === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveBranch(tab.id)}
                    className={`px-gutter-sm py-gutter-xs rounded font-label text-label-sm transition-colors duration-state-change whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Skill Tree List */}
          <div className="flex flex-col gap-gutter-sm">
            {filteredSkills.map((skill) => {
              const prioColor =
                skill.priority === 'MUST'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : skill.priority === 'SHOULD'
                  ? 'bg-xp-container text-on-xp-container'
                  : 'bg-light-surface-container-high text-light-on-surface-variant';

              return (
                <div
                  key={skill.id}
                  className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <span
                        className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full shrink-0 ${prioColor}`}
                      >
                        {skill.priority}
                      </span>
                      <span className="font-title text-title-md text-light-on-surface">
                        {skill.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-gutter-xs" aria-label="Confidence rating">
                      {([1, 2, 3, 4, 5] as const).map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setSkillConfidence(skill.id, n)}
                          aria-label={`Set ${skill.name} confidence to ${n} out of 5`}
                          aria-pressed={skill.conf === n}
                          className={`w-7 h-7 rounded-sm font-mono text-mono-sm tabular-nums transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                            n <= skill.conf
                              ? 'bg-light-primary text-light-on-primary'
                              : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-md">
                    <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skill.learned}
                        onChange={() => toggleSkillGate(skill.id, 'learned')}
                        className="w-4 h-4 rounded-sm border border-light-outline text-light-primary accent-[#005C55] focus:ring-light-primary"
                      />
                      <span className="font-body text-body-md text-light-on-surface">
                        Learned (+15)
                      </span>
                    </label>

                    <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skill.lab}
                        onChange={() => toggleSkillGate(skill.id, 'lab')}
                        className="w-4 h-4 rounded-sm border border-light-outline text-light-primary accent-[#005C55] focus:ring-light-primary"
                      />
                      <span className="font-body text-body-md text-light-on-surface">
                        Lab (+30)
                      </span>
                    </label>

                    <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skill.loud}
                        onChange={() => toggleSkillGate(skill.id, 'loud')}
                        className="w-4 h-4 rounded-sm border border-light-outline text-light-primary accent-[#005C55] focus:ring-light-primary"
                      />
                      <span className="font-body text-body-md text-light-on-surface">
                        Out loud (+25)
                      </span>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* 5 Portfolio Projects (Phase 3 Deliverables) */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                5 GitHub Portfolio Projects
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Phase 3 deliverables (Days 26–40) · +50 XP per completed milestone step
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-primary bg-light-surface-variant px-gutter-sm py-gutter-xs rounded-full tabular-nums shrink-0">
              {doneProjectSteps} / {totalProjectSteps} Steps
            </span>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {state.projects.map((project) => {
              const doneCount = project.steps.filter((st) => st.done).length;
              const isComplete = doneCount === project.steps.length;
              return (
                <div
                  key={project.id}
                  className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <span className="font-mono text-mono-sm bg-light-secondary-container text-light-on-secondary-container px-gutter-sm py-gutter-xs rounded-full shrink-0">
                        {project.code}
                      </span>
                      <span className="font-title text-title-md text-light-on-surface">
                        {project.title}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        isComplete ? 'text-success' : 'text-light-on-surface-variant'
                      }`}
                    >
                      {project.phaseDays} · {doneCount}/{project.steps.length}
                    </span>
                  </div>

                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {project.summary}
                  </p>

                  <div className="flex flex-col gap-gutter-xs">
                    {project.steps.map((step, idx) => (
                      <label key={idx} className="inline-flex items-start gap-gutter-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={step.done}
                          onChange={() => toggleProjectStep(project.id, idx)}
                          className="mt-0.5 w-4 h-4 rounded-sm border border-light-outline text-light-primary accent-[#005C55] focus:ring-light-primary shrink-0"
                        />
                        <span
                          className={`font-body text-body-md ${
                            step.done
                              ? 'line-through text-light-outline'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {step.label}
                        </span>
                      </label>
                    ))}
                  </div>

                  <div className="pt-gutter-xs">
                    <input
                      type="url"
                      value={project.repoUrl}
                      onChange={(e) => updateProjectRepoUrl(project.id, e.target.value)}
                      placeholder="https://github.com/username/project-repo"
                      aria-label={`${project.title} GitHub repository URL`}
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-mono text-mono-sm text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </div>

      {/* Right Column (5 cols): Habit Customization + Weakest 3 Skills */}
      <div className="lg:col-span-5 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* Habit Customization Card */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Customize Daily Habits
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Tune targets, XP weights, or add personal disciplines.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-primary bg-light-surface-variant px-gutter-sm py-gutter-xs rounded-full tabular-nums shrink-0">
              {activeHabitsCount} Active
            </span>
          </header>

          {/* Editable Habit List */}
          <div className="flex flex-col gap-gutter-sm">
            {state.habits.map((h) => (
              <div
                key={h.id}
                className={`flex items-center justify-between gap-gutter-sm p-gutter-sm rounded border border-light-outline-variant ${
                  h.active ? 'bg-light-surface-container-low' : 'bg-light-surface-container-high'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-label text-label-lg text-light-on-surface truncate">
                    {h.name}
                  </div>
                  <div className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    Target: {h.target} · +{h.xp} XP
                  </div>
                </div>

                <div className="flex items-center gap-gutter-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleHabitActive(h.id)}
                    className={`px-gutter-sm py-gutter-xs rounded font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                      h.active
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-light-surface-container-lowest text-light-outline border border-light-outline-variant'
                    }`}
                  >
                    {h.active ? 'Active' : 'Paused'}
                  </button>
                  {h.isCustom && (
                    <button
                      type="button"
                      onClick={() => deleteHabit(h.id)}
                      aria-label={`Remove custom habit ${h.name}`}
                      className="p-1.5 rounded text-light-outline hover:text-light-error hover:bg-light-error-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Add New Habit Form */}
          <form
            onSubmit={handleAddHabit}
            className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm"
          >
            <div className="font-label text-label-sm text-light-on-surface">Add Custom Habit</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <input
                type="text"
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
                placeholder="e.g. Read 1 DFIR write-up"
                aria-label="Custom habit name"
                className="sm:col-span-2 rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              <select
                value={newHabitXp}
                onChange={(e) => setNewHabitXp(Number(e.target.value))}
                aria-label="Custom habit XP reward"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-2 py-2 font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                <option value={15}>+15 XP</option>
                <option value={25}>+25 XP</option>
                <option value={40}>+40 XP</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <input
                type="text"
                value={newHabitTarget}
                onChange={(e) => setNewHabitTarget(e.target.value)}
                placeholder="Target (e.g. 20 min)"
                aria-label="Custom habit target"
                className="flex-1 min-w-0 rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              <button
                type="submit"
                className="shrink-0 inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span>Add Habit</span>
              </button>
            </div>
          </form>
        </article>

        {/* Weakest 3 Skills (Phase 4 Focus) */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Weakest 3 Skills
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Auto-flagged from lowest confidence for Phase 4 review.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-tertiary bg-light-error-container px-gutter-sm py-gutter-xs rounded-full shrink-0">
              Priority
            </span>
          </header>

          <div className="flex flex-col gap-gutter-xs">
            {weakestMustSkills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => setActiveBranch(skill.branch)}
                className="flex items-center justify-between p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary transition-colors duration-state-change text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="font-body text-body-md text-light-on-surface">{skill.name}</span>
                <span className="font-mono text-mono-sm text-light-tertiary tabular-nums shrink-0 ml-2">
                  Conf {skill.conf}/5
                </span>
              </button>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { useSoc50 } from '../context/Soc50Context';
import { JobStatus } from '../types/soc50';

const JOB_STATUSES: JobStatus[] = ['Applied', 'Screen', 'Technical', 'Offer', 'Rejected'];

const CHECKLIST_ITEMS = [
  { key: 'resume_bullets', label: 'SOC L1 resume rewritten around lab outputs & measurable triage' },
  { key: 'github_pinned', label: '5 SOC portfolio repositories pinned & READMEs verified' },
  { key: 'linkedin_headline', label: 'LinkedIn headline + Featured section updated with project links' },
  { key: 'star_stories', label: '5 STAR behavioral stories prepared & timed under 2 minutes' },
  { key: 'mock_walkthrough', label: '45-min mock technical interview completed out loud' },
];

export function JobModeView() {
  const {
    state,
    addJobApplication,
    updateJobStatus,
    deleteJobApplication,
    toggleJobChecklistItem,
  } = useSoc50();

  const [statusFilter, setStatusFilter] = useState<'ALL' | JobStatus>('ALL');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('SOC Analyst L1');
  const [location, setLocation] = useState('');
  const [source, setSource] = useState('LinkedIn');
  const [notes, setNotes] = useState('');

  const filteredJobs = useMemo(() => {
    return statusFilter === 'ALL'
      ? state.jobs
      : state.jobs.filter((j) => j.status === statusFilter);
  }, [state.jobs, statusFilter]);

  const targetCount = 40;
  const progressPct = Math.min(100, Math.round((state.jobs.length / targetCount) * 100));

  const checklistDoneCount = CHECKLIST_ITEMS.filter((c) => state.jobChecklist[c.key]).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    addJobApplication({
      company: company.trim(),
      role: role.trim(),
      location: location.trim() || 'Remote',
      source: source.trim() || 'LinkedIn',
      appliedDate: new Date().toISOString().slice(0, 10),
      status: 'Applied',
      notes: notes.trim(),
    });
    setCompany('');
    setLocation('');
    setNotes('');
  };

  const statusBadgeClass = (status: JobStatus) => {
    switch (status) {
      case 'Offer':
      case 'Technical':
        return 'bg-success-container text-on-success-container';
      case 'Screen':
        return 'bg-xp-container text-on-xp-container';
      case 'Rejected':
        return 'bg-light-error-container text-light-on-error-container';
      default:
        return 'bg-light-secondary-container text-light-on-secondary-container';
    }
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
      {/* Left Column (7 cols): 40+ Target Progress & Application Ledger */}
      <div className="lg:col-span-7 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* 40+ Target Progress Card */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                40+ Application Sprint
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Start applying on Day 25 — do not wait to feel ready. +30 XP per logged application.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-primary bg-light-surface-variant px-gutter-sm py-gutter-xs rounded-full tabular-nums shrink-0">
              {state.jobs.length} / {targetCount} Logged
            </span>
          </header>

          <div>
            <div className="flex items-center justify-between font-mono text-mono-sm text-light-on-surface-variant mb-gutter-xs tabular-nums">
              <span>Phase 4 Target Progress</span>
              <span>{progressPct}%</span>
            </div>
            <div className="w-full h-2.5 bg-light-surface-container-high rounded-full overflow-hidden">
              <div
                className="h-full bg-light-primary rounded-full transition-all duration-surface-enter"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-gutter-xs" role="tablist" aria-label="Filter applications by status">
            {(['ALL', ...JOB_STATUSES] as const).map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(st)}
                  className={`px-gutter-sm py-gutter-xs rounded font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                  }`}
                >
                  {st === 'ALL' ? `All (${state.jobs.length})` : st}
                </button>
              );
            })}
          </div>

          {/* Application Rows */}
          {filteredJobs.length === 0 ? (
            <div className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low text-body-md text-light-on-surface-variant">
              No applications match this status filter yet. Log a new SOC L1 application on the right.
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <div className="font-title text-title-md text-light-on-surface">
                        {job.company} · {job.role}
                      </div>
                      <div className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {job.location} · {job.source} · {job.appliedDate}
                      </div>
                    </div>

                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <select
                        value={job.status}
                        onChange={(e) => updateJobStatus(job.id, e.target.value as JobStatus)}
                        aria-label={`Status for ${job.company}`}
                        className={`rounded-full px-gutter-sm py-gutter-xs font-label text-label-sm border-0 focus:ring-2 focus:ring-light-primary ${statusBadgeClass(
                          job.status
                        )}`}
                      >
                        {JOB_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-white text-light-on-surface">
                            {s}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => deleteJobApplication(job.id)}
                        aria-label={`Delete ${job.company} application`}
                        className="p-1.5 rounded text-light-outline hover:text-light-error hover:bg-light-error-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                  {job.notes && (
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {job.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </article>
      </div>

      {/* Right Column (5 cols): Log New Application + Launch Checklist */}
      <div className="lg:col-span-5 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* Log New Application Card */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Log Application
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Every submission earns +30 XP toward SOC L1 Ready.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-on-xp-container bg-xp-container px-gutter-sm py-gutter-xs rounded-full shrink-0">
              +30 XP
            </span>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="job-company" className="font-label text-label-sm text-light-on-surface">
                Company
              </label>
              <input
                id="job-company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. CrowdStrike, Arctic Wolf, local MSSP"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="job-role" className="font-label text-label-sm text-light-on-surface">
                Role Title
              </label>
              <input
                id="job-role"
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="job-location" className="font-label text-label-sm text-light-on-surface">
                  Location
                </label>
                <input
                  id="job-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Remote / City"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="job-source" className="font-label text-label-sm text-light-on-surface">
                  Source
                </label>
                <select
                  id="job-source"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-2 py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="LinkedIn">LinkedIn</option>
                  <option value="Company Careers">Company Careers</option>
                  <option value="Indeed">Indeed</option>
                  <option value="Referral">Referral</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="job-notes" className="font-label text-label-sm text-light-on-surface">
                Tailoring Notes
              </label>
              <textarea
                id="job-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Which project or skill did you highlight?"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <button
              type="submit"
              className="mt-1 inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm rounded font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                add_task
              </span>
              <span>Log Application</span>
            </button>
          </form>
        </article>

        {/* Job Readiness Checklist */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Launch Checklist
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Must-have assets for Phase 4 job sprints.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-primary bg-light-surface-variant px-gutter-sm py-gutter-xs rounded-full tabular-nums shrink-0">
              {checklistDoneCount} / {CHECKLIST_ITEMS.length}
            </span>
          </header>

          <div className="flex flex-col gap-gutter-xs">
            {CHECKLIST_ITEMS.map((item) => {
              const checked = Boolean(state.jobChecklist[item.key]);
              return (
                <label
                  key={item.key}
                  className="flex items-start gap-gutter-sm p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant cursor-pointer hover:border-light-primary transition-colors duration-state-change"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleJobChecklistItem(item.key)}
                    className="mt-0.5 w-4 h-4 rounded-sm border border-light-outline text-light-primary accent-[#005C55] focus:ring-light-primary shrink-0"
                  />
                  <span className="font-body text-body-md text-light-on-surface">{item.label}</span>
                </label>
              );
            })}
          </div>
        </article>
      </div>
    </div>
  );
}

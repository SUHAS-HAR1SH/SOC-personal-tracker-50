import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_HABITS,
  INITIAL_JOBS,
  INITIAL_PROJECTS,
  INITIAL_SKILLS,
  INITIAL_WEEKLY_REVIEWS,
  MILESTONE_DAYS,
  MISSIONS,
} from '../data/curriculum';
import {
  JobApplication,
  JobStatus,
  NavTab,
  SkillGate,
  Soc50State,
  WeeklyReview,
} from '../types/soc50';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'soc50_tracker_state_v1';

function createInitialState(): Soc50State {
  return {
    xp: 1250,
    activeDay: 8,
    completedDays: [1, 2, 3, 4, 5, 6, 7],
    dayLogs: {
      1: {
        hours: 2.5,
        notes: 'Installed VirtualBox, Windows 11 Eval, Ubuntu 24.04, and Wireshark. Clean baseline snapshots saved.',
      },
      2: {
        hours: 2.5,
        notes: 'Captured live DNS/TLS session in Wireshark. Extracted top 12 queried domains + 2 filter screenshots.',
      },
      3: {
        hours: 2.0,
        notes: 'Completed 20 CIDR subnetting drills (/24, /26, /28) and mapped OSI Layer 2–7 headers.',
      },
      4: {
        hours: 2.5,
        notes: 'Wrote own-word summary of DNS, DHCP DORA, HTTP/HTTPS, and top 15 ports.',
      },
      5: {
        hours: 2.5,
        notes: 'Cleared OverTheWire Bandit levels 0–10; practiced chmod, find, and file inspection.',
      },
      6: {
        hours: 2.5,
        notes: 'Used grep/awk/sort/uniq on sample auth.log and audited active sockets with ss -tulnp.',
      },
      7: {
        hours: 2.5,
        notes: 'Explored Windows local users/groups, services.msc, and Security/System Event Viewer logs.',
      },
      8: {
        hours: 2.0,
        notes: 'Installed Sysmon with SwiftOnSecurity XML. Triggered 5 failed RDP logins and verified Event 4625 followed by 4624.',
      },
    },
    habits: INITIAL_HABITS,
    completedHabitsToday: [1, 2, 4],
    skills: INITIAL_SKILLS,
    projects: INITIAL_PROJECTS,
    jobs: INITIAL_JOBS,
    jobChecklist: {
      resume_bullets: true,
      github_pinned: false,
      linkedin_headline: true,
      star_stories: false,
      mock_walkthrough: false,
    },
    weeklyReviews: INITIAL_WEEKLY_REVIEWS,
    profile: {
      name: 'Alex Rivera',
      initials: 'AR',
      email: 'alex.rivera@gmail.com',
      lastSyncedLabel: 'Local preview · Sign in to sync',
    },
  };
}

function loadLocalState(): Soc50State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<Soc50State>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      dayLogs: { ...base.dayLogs, ...(parsed.dayLogs || {}) },
      profile: { ...base.profile, ...(parsed.profile || {}) },
      jobChecklist: { ...base.jobChecklist, ...(parsed.jobChecklist || {}) },
    };
  } catch {
    return createInitialState();
  }
}

interface Soc50ContextValue {
  state: Soc50State;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  pendingMentorPrompt: string | null;
  askMentorWithPrompt: (prompt: string) => void;
  consumePendingMentorPrompt: () => void;
  selectDay: (day: number) => void;
  saveDayLog: (day: number, hours: number, notes: string) => void;
  toggleCompleteDay: (day: number) => void;
  toggleHabitToday: (habitId: number) => void;
  toggleHabitActive: (habitId: number) => void;
  addCustomHabit: (name: string, target: string, xp: number) => void;
  deleteHabit: (habitId: number) => void;
  toggleSkillGate: (skillId: number, gate: SkillGate) => void;
  setSkillConfidence: (skillId: number, conf: 1 | 2 | 3 | 4 | 5) => void;
  toggleProjectStep: (projectId: number, stepIndex: number) => void;
  updateProjectRepoUrl: (projectId: number, repoUrl: string) => void;
  addJobApplication: (job: Omit<JobApplication, 'id'>) => void;
  updateJobStatus: (id: number, status: JobStatus) => void;
  deleteJobApplication: (id: number) => void;
  toggleJobChecklistItem: (key: string) => void;
  saveWeeklyReview: (review: Omit<WeeklyReview, 'savedAt'>) => void;
  updateProfile: (name: string, email: string) => void;
  syncNow: () => Promise<void>;
  isSyncing: boolean;
  syncError: string | null;
  exportStateJson: () => string;
  importStateJson: (rawJson: string) => boolean;
  resetAllProgress: () => void;
  stuckSeconds: number;
  stuckRunning: boolean;
  toggleStuckTimer: () => void;
  resetStuckTimer: () => void;
  readinessPct: number;
  masteryPct: number;
  streakDays: number;
  nextBossDay: number | null;
}

const Soc50Context = createContext<Soc50ContextValue | null>(null);

export function Soc50Provider({ children }: { children: React.ReactNode }) {
  const { user, getIdToken } = useAuth();
  const [state, setState] = useState<Soc50State>(loadLocalState);
  const [activeTab, setActiveTab] = useState<NavTab>('mission');
  const [pendingMentorPrompt, setPendingMentorPrompt] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // 30-Min Stuck Rule Timer (1800 seconds)
  const [stuckSeconds, setStuckSeconds] = useState(1800);
  const [stuckRunning, setStuckRunning] = useState(false);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const token = await getIdToken();
      if (!token) return null;
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'Sync request failed');
      }
      return response.json();
    },
    [getIdToken]
  );

  // Load persisted state from server when Google user signs in
  const loadCloudState = useCallback(async () => {
    if (!user) return;
    setIsSyncing(true);
    setSyncError(null);
    try {
      const remote = (await authFetch('/api/tracker/state')) as Soc50State | null;
      if (remote) {
        setState({
          ...remote,
          profile: {
            ...remote.profile,
            lastSyncedLabel: 'Just now · Cross-device',
          },
        });
      }
    } catch (err) {
      console.error('Failed to sync account state:', err);
      setSyncError('Unable to refresh synced state right now. Your changes remain active locally.');
    } finally {
      setIsSyncing(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    if (user) {
      void loadCloudState();
    } else {
      setState(loadLocalState());
      setSyncError(null);
    }
  }, [user, loadCloudState]);

  // Persist local mirror for fast boot / offline preview
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [state, user]);

  useEffect(() => {
    if (!stuckRunning) return;
    const timer = window.setInterval(() => {
      setStuckSeconds((prev) => {
        if (prev <= 1) {
          setStuckRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stuckRunning]);

  const persistCore = useCallback(
    (patch: Record<string, unknown>) => {
      if (!user) return;
      void authFetch('/api/tracker/core', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }).catch((err) => {
        console.error('Background save failed:', err);
        setSyncError('Could not save recent change. Click Sync Now to retry.');
      });
    },
    [user, authFetch]
  );

  const askMentorWithPrompt = (prompt: string) => {
    setPendingMentorPrompt(prompt);
    setActiveTab('mentor');
  };

  const consumePendingMentorPrompt = () => {
    setPendingMentorPrompt(null);
  };

  const selectDay = (day: number) => {
    setState((prev) => ({ ...prev, activeDay: day }));
    persistCore({ activeDay: day });
  };

  const saveDayLog = (day: number, hours: number, notes: string) => {
    setState((prev) => ({
      ...prev,
      dayLogs: {
        ...prev.dayLogs,
        [day]: {
          hours,
          notes,
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      },
      profile: {
        ...prev.profile,
        lastSyncedLabel: user ? 'Just now · Cross-device' : 'Saved locally',
      },
    }));

    if (user) {
      void authFetch(`/api/tracker/day-logs/${day}`, {
        method: 'PUT',
        body: JSON.stringify({ hours, notes }),
      }).catch((err) => {
        console.error('Failed to save day log:', err);
        setSyncError('Could not save day log.');
      });
    }
  };

  const toggleCompleteDay = (day: number) => {
    setState((prev) => {
      const exists = prev.completedDays.includes(day);
      const mission = MISSIONS.find((m) => m.day === day);
      const reward = mission?.xpReward ?? 150;
      const nextCompleted = exists
        ? prev.completedDays.filter((d) => d !== day)
        : [...prev.completedDays, day].sort((a, b) => a - b);
      const nextXp = Math.max(0, prev.xp + (exists ? -reward : reward));

      persistCore({ completedDays: nextCompleted, xp: nextXp });

      return {
        ...prev,
        completedDays: nextCompleted,
        xp: nextXp,
        profile: {
          ...prev.profile,
          lastSyncedLabel: user ? 'Just now · Cross-device' : 'Saved locally',
        },
      };
    });
  };

  const toggleHabitToday = (habitId: number) => {
    setState((prev) => {
      const habit = prev.habits.find((h) => h.id === habitId);
      const xpDelta = habit?.xp ?? 25;
      const checked = prev.completedHabitsToday.includes(habitId);
      const nextChecked = checked
        ? prev.completedHabitsToday.filter((id) => id !== habitId)
        : [...prev.completedHabitsToday, habitId];
      const nextXp = Math.max(0, prev.xp + (checked ? -xpDelta : xpDelta));

      persistCore({ completedHabitsToday: nextChecked, xp: nextXp });

      return {
        ...prev,
        completedHabitsToday: nextChecked,
        xp: nextXp,
      };
    });
  };

  const toggleHabitActive = (habitId: number) => {
    setState((prev) => {
      const target = prev.habits.find((h) => h.id === habitId);
      const nextActive = target ? !target.active : true;
      if (user) {
        void authFetch(`/api/tracker/habits/${habitId}`, {
          method: 'PATCH',
          body: JSON.stringify({ active: nextActive }),
        }).catch(() => setSyncError('Could not update habit state.'));
      }
      return {
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? { ...h, active: nextActive } : h)),
      };
    });
  };

  const addCustomHabit = (name: string, target: string, xp: number) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const cleanTarget = target.trim() || 'Daily';

    if (user) {
      void authFetch('/api/tracker/habits', {
        method: 'POST',
        body: JSON.stringify({ name: trimmed, target: cleanTarget, xp }),
      })
        .then((created) => {
          if (created) {
            setState((prev) => ({
              ...prev,
              habits: [
                ...prev.habits,
                {
                  id: created.id,
                  name: created.name,
                  target: created.target,
                  xp: created.xp,
                  active: created.active,
                  isCustom: true,
                },
              ],
            }));
          }
        })
        .catch(() => setSyncError('Could not save custom habit.'));
      return;
    }

    setState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: Date.now(),
          name: trimmed,
          target: cleanTarget,
          xp,
          active: true,
          isCustom: true,
        },
      ],
    }));
  };

  const deleteHabit = (habitId: number) => {
    setState((prev) => {
      const nextChecked = prev.completedHabitsToday.filter((id) => id !== habitId);
      if (user) {
        void authFetch(`/api/tracker/habits/${habitId}`, { method: 'DELETE' }).catch(() =>
          setSyncError('Could not delete habit.')
        );
        persistCore({ completedHabitsToday: nextChecked });
      }
      return {
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        completedHabitsToday: nextChecked,
      };
    });
  };

  const toggleSkillGate = (skillId: number, gate: SkillGate) => {
    const gateXp = gate === 'learned' ? 15 : gate === 'lab' ? 30 : 25;
    setState((prev) => {
      let delta = 0;
      let updatedSkill = prev.skills.find((s) => s.id === skillId);
      const nextSkills = prev.skills.map((skill) => {
        if (skill.id !== skillId) return skill;
        const nextVal = !skill[gate];
        delta = nextVal ? gateXp : -gateXp;
        updatedSkill = { ...skill, [gate]: nextVal };
        return updatedSkill;
      });
      const nextXp = Math.max(0, prev.xp + delta);

      if (user && updatedSkill) {
        void authFetch(`/api/tracker/skills/${skillId}`, {
          method: 'PUT',
          body: JSON.stringify({
            learned: updatedSkill.learned,
            lab: updatedSkill.lab,
            loud: updatedSkill.loud,
            conf: updatedSkill.conf,
          }),
        }).catch(() => setSyncError('Could not save skill progress.'));
        persistCore({ xp: nextXp });
      }

      return {
        ...prev,
        skills: nextSkills,
        xp: nextXp,
      };
    });
  };

  const setSkillConfidence = (skillId: number, conf: 1 | 2 | 3 | 4 | 5) => {
    setState((prev) => {
      const target = prev.skills.find((s) => s.id === skillId);
      if (user && target) {
        void authFetch(`/api/tracker/skills/${skillId}`, {
          method: 'PUT',
          body: JSON.stringify({
            learned: target.learned,
            lab: target.lab,
            loud: target.loud,
            conf,
          }),
        }).catch(() => setSyncError('Could not update skill confidence.'));
      }
      return {
        ...prev,
        skills: prev.skills.map((s) => (s.id === skillId ? { ...s, conf } : s)),
      };
    });
  };

  const toggleProjectStep = (projectId: number, stepIndex: number) => {
    setState((prev) => {
      let delta = 0;
      let updatedProject = prev.projects.find((p) => p.id === projectId);
      const nextProjects = prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const nextSteps = p.steps.map((step, idx) => {
          if (idx !== stepIndex) return step;
          const nextDone = !step.done;
          delta = nextDone ? 50 : -50;
          return { ...step, done: nextDone };
        });
        updatedProject = { ...p, steps: nextSteps };
        return updatedProject;
      });
      const nextXp = Math.max(0, prev.xp + delta);

      if (user && updatedProject) {
        void authFetch(`/api/tracker/projects/${projectId}`, {
          method: 'PUT',
          body: JSON.stringify({
            repoUrl: updatedProject.repoUrl,
            steps: updatedProject.steps.map((st) => st.done),
          }),
        }).catch(() => setSyncError('Could not save project step.'));
        persistCore({ xp: nextXp });
      }

      return {
        ...prev,
        projects: nextProjects,
        xp: nextXp,
      };
    });
  };

  const updateProjectRepoUrl = (projectId: number, repoUrl: string) => {
    setState((prev) => {
      const target = prev.projects.find((p) => p.id === projectId);
      if (user && target) {
        void authFetch(`/api/tracker/projects/${projectId}`, {
          method: 'PUT',
          body: JSON.stringify({
            repoUrl,
            steps: target.steps.map((st) => st.done),
          }),
        }).catch(() => setSyncError('Could not save project link.'));
      }
      return {
        ...prev,
        projects: prev.projects.map((p) => (p.id === projectId ? { ...p, repoUrl } : p)),
      };
    });
  };

  const addJobApplication = (job: Omit<JobApplication, 'id'>) => {
    if (user) {
      void authFetch('/api/tracker/jobs', {
        method: 'POST',
        body: JSON.stringify(job),
      })
        .then((created) => {
          if (created) {
            setState((prev) => {
              const nextXp = prev.xp + 30;
              persistCore({ xp: nextXp });
              return {
                ...prev,
                jobs: [created, ...prev.jobs],
                xp: nextXp,
              };
            });
          }
        })
        .catch(() => setSyncError('Could not save job application.'));
      return;
    }

    setState((prev) => ({
      ...prev,
      jobs: [{ ...job, id: Date.now() }, ...prev.jobs],
      xp: prev.xp + 30,
    }));
  };

  const updateJobStatus = (id: number, status: JobStatus) => {
    if (user) {
      void authFetch(`/api/tracker/jobs/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }).catch(() => setSyncError('Could not update job status.'));
    }
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === id ? { ...j, status } : j)),
    }));
  };

  const deleteJobApplication = (id: number) => {
    if (user) {
      void authFetch(`/api/tracker/jobs/${id}`, { method: 'DELETE' }).catch(() =>
        setSyncError('Could not delete application.')
      );
    }
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.filter((j) => j.id !== id),
    }));
  };

  const toggleJobChecklistItem = (key: string) => {
    setState((prev) => {
      const nextChecklist = {
        ...prev.jobChecklist,
        [key]: !prev.jobChecklist[key],
      };
      persistCore({ jobChecklist: nextChecklist });
      return {
        ...prev,
        jobChecklist: nextChecklist,
      };
    });
  };

  const saveWeeklyReview = (review: Omit<WeeklyReview, 'savedAt'>) => {
    const savedAt = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const fullReview: WeeklyReview = { ...review, savedAt };

    setState((prev) => {
      const existing = prev.weeklyReviews.some((r) => r.week === review.week);
      const nextReviews = existing
        ? prev.weeklyReviews.map((r) => (r.week === review.week ? fullReview : r))
        : [fullReview, ...prev.weeklyReviews].sort((a, b) => b.week - a.week);
      const nextXp = existing ? prev.xp : prev.xp + 100;

      if (user) {
        void authFetch(`/api/tracker/reviews/${review.week}`, {
          method: 'PUT',
          body: JSON.stringify(fullReview),
        }).catch(() => setSyncError('Could not save Sunday review.'));
        if (!existing) {
          persistCore({ xp: nextXp });
        }
      }

      return {
        ...prev,
        weeklyReviews: nextReviews,
        xp: nextXp,
      };
    });
  };

  const updateProfile = (name: string, email: string) => {
    const cleanName = name.trim() || 'Alex Rivera';
    const cleanEmail = email.trim() || 'alex.rivera@gmail.com';
    const parts = cleanName.split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : cleanName.slice(0, 2).toUpperCase();

    persistCore({ displayName: cleanName, email: cleanEmail });

    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: cleanName,
        initials,
        email: cleanEmail,
        lastSyncedLabel: user ? 'Just now · Cross-device' : 'Profile updated locally',
      },
    }));
  };

  const syncNow = async () => {
    if (user) {
      await loadCloudState();
      return;
    }
    setIsSyncing(true);
    window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // ignore
      }
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          lastSyncedLabel: 'Just now · Local cache',
        },
      }));
      setIsSyncing(false);
    }, 300);
  };

  const exportStateJson = () => JSON.stringify(state, null, 2);

  const importStateJson = (rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson) as Soc50State;
      if (!Array.isArray(parsed.completedDays) || !Array.isArray(parsed.skills)) {
        return false;
      }
      setState(parsed);
      if (user) {
        persistCore({
          xp: parsed.xp,
          activeDay: parsed.activeDay,
          completedDays: parsed.completedDays,
          jobChecklist: parsed.jobChecklist,
        });
      }
      return true;
    } catch {
      return false;
    }
  };

  const resetAllProgress = () => {
    setStuckSeconds(1800);
    setStuckRunning(false);
    if (user) {
      void authFetch('/api/tracker/reset', { method: 'POST' })
        .then((fresh) => {
          if (fresh) setState(fresh);
        })
        .catch(() => setSyncError('Could not reset synced data.'));
      return;
    }
    setState(createInitialState());
  };

  const toggleStuckTimer = () => setStuckRunning((r) => !r);
  const resetStuckTimer = () => {
    setStuckRunning(false);
    setStuckSeconds(1800);
  };

  const readinessPct = Math.round((state.completedDays.length / 50) * 100);

  const masteryPct = useMemo(() => {
    const totalGates = state.skills.length * 3;
    const doneGates = state.skills.reduce(
      (acc, s) => acc + (s.learned ? 1 : 0) + (s.lab ? 1 : 0) + (s.loud ? 1 : 0),
      0
    );
    return Math.round((doneGates / totalGates) * 100);
  }, [state.skills]);

  const streakDays = useMemo(() => {
    if (state.completedDays.length === 0) return 0;
    const set = new Set(state.completedDays);
    const maxDay = Math.max(...state.completedDays);
    let count = 0;
    for (let d = maxDay; d >= 1; d--) {
      if (set.has(d)) count++;
      else break;
    }
    return count;
  }, [state.completedDays]);

  const nextBossDay = useMemo(() => {
    const sortedMilestones = Array.from(MILESTONE_DAYS).sort((a, b) => a - b);
    const pending = sortedMilestones.find((d) => !state.completedDays.includes(d));
    return pending ?? null;
  }, [state.completedDays]);

  return (
    <Soc50Context.Provider
      value={{
        state,
        activeTab,
        setActiveTab,
        pendingMentorPrompt,
        askMentorWithPrompt,
        consumePendingMentorPrompt,
        selectDay,
        saveDayLog,
        toggleCompleteDay,
        toggleHabitToday,
        toggleHabitActive,
        addCustomHabit,
        deleteHabit,
        toggleSkillGate,
        setSkillConfidence,
        toggleProjectStep,
        updateProjectRepoUrl,
        addJobApplication,
        updateJobStatus,
        deleteJobApplication,
        toggleJobChecklistItem,
        saveWeeklyReview,
        updateProfile,
        syncNow,
        isSyncing,
        syncError,
        exportStateJson,
        importStateJson,
        resetAllProgress,
        stuckSeconds,
        stuckRunning,
        toggleStuckTimer,
        resetStuckTimer,
        readinessPct,
        masteryPct,
        streakDays,
        nextBossDay,
      }}
    >
      {children}
    </Soc50Context.Provider>
  );
}

export function useSoc50() {
  const ctx = useContext(Soc50Context);
  if (!ctx) throw new Error('useSoc50 must be used within Soc50Provider');
  return ctx;
}

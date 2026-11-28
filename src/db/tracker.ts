import { and, asc, desc, eq } from 'drizzle-orm';
import { INITIAL_PROJECTS, INITIAL_SKILLS } from '../data/curriculum.ts';
import type {
  DayLog,
  JobApplication,
  JobStatus,
  SkillGate,
  Soc50State,
  WeeklyReview,
} from '../types/soc50.ts';
import { db } from './index.ts';
import {
  dayLogs,
  habits,
  jobApplications,
  userProjects,
  userSkills,
  users,
  weeklyReviews,
} from './schema.ts';
import { getOrCreateUser } from './users.ts';

function computeInitials(name: string): string {
  const clean = name.trim() || 'AR';
  const parts = clean.split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : clean.slice(0, 2).toUpperCase();
}

export async function getFullTrackerState(
  uid: string,
  email: string,
  displayName?: string
): Promise<Soc50State> {
  try {
    const user = await getOrCreateUser(uid, email, displayName);

    const [logsRows, habitRows, skillRows, projectRows, jobRows, reviewRows] = await Promise.all([
      db.select().from(dayLogs).where(eq(dayLogs.userId, user.id)),
      db.select().from(habits).where(eq(habits.userId, user.id)).orderBy(asc(habits.id)),
      db.select().from(userSkills).where(eq(userSkills.userId, user.id)),
      db.select().from(userProjects).where(eq(userProjects.userId, user.id)),
      db
        .select()
        .from(jobApplications)
        .where(eq(jobApplications.userId, user.id))
        .orderBy(desc(jobApplications.id)),
      db
        .select()
        .from(weeklyReviews)
        .where(eq(weeklyReviews.userId, user.id))
        .orderBy(desc(weeklyReviews.week)),
    ]);

    const dayLogsMap: Record<number, DayLog> = {};
    for (const row of logsRows) {
      dayLogsMap[row.day] = {
        hours: row.hours,
        notes: row.notes,
        updatedAt: row.updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    }

    const skillRowMap = new Map(skillRows.map((r) => [r.skillId, r]));
    const mergedSkills = INITIAL_SKILLS.map((base) => {
      const saved = skillRowMap.get(base.id);
      if (!saved) return base;
      const clampedConf = Math.min(5, Math.max(1, saved.conf)) as 1 | 2 | 3 | 4 | 5;
      return {
        ...base,
        learned: saved.learned,
        lab: saved.lab,
        loud: saved.loud,
        conf: clampedConf,
      };
    });

    const projectRowMap = new Map(projectRows.map((r) => [r.projectId, r]));
    const mergedProjects = INITIAL_PROJECTS.map((base) => {
      const saved = projectRowMap.get(base.id);
      if (!saved) return base;
      return {
        ...base,
        repoUrl: saved.repoUrl,
        steps: base.steps.map((st, idx) => ({
          ...st,
          done: Boolean(saved.steps[idx]),
        })),
      };
    });

    const mappedJobs: JobApplication[] = jobRows.map((j) => ({
      id: j.id,
      company: j.company,
      role: j.role,
      location: j.location,
      source: j.source,
      appliedDate: j.appliedDate,
      status: j.status as JobStatus,
      notes: j.notes,
    }));

    const mappedReviews: WeeklyReview[] = reviewRows.map((r) => ({
      week: r.week,
      label: r.label,
      wins: r.wins,
      blocker: r.blocker,
      nextPriority: r.nextPriority,
      hoursLogged: r.hoursLogged,
      savedAt: r.savedAt,
    }));

    return {
      xp: user.xp,
      activeDay: user.activeDay,
      completedDays: user.completedDays,
      dayLogs: dayLogsMap,
      habits: habitRows.map((h) => ({
        id: h.id,
        name: h.name,
        target: h.target,
        xp: h.xp,
        active: h.active,
        isCustom: h.isCustom,
      })),
      completedHabitsToday: user.completedHabitsToday,
      skills: mergedSkills,
      projects: mergedProjects,
      jobs: mappedJobs,
      jobChecklist: user.jobChecklist,
      weeklyReviews: mappedReviews,
      profile: {
        name: user.displayName,
        initials: computeInitials(user.displayName),
        email: user.email,
        lastSyncedLabel: 'Synced · Cross-device',
      },
    };
  } catch (error) {
    console.error('Failed to load tracker state:', error);
    throw new Error('Could not load your tracker data. Please try again.', { cause: error });
  }
}

export async function updateUserCoreFields(
  userId: number,
  fields: Partial<{
    displayName: string;
    email: string;
    xp: number;
    activeDay: number;
    completedDays: number[];
    completedHabitsToday: number[];
    jobChecklist: Record<string, boolean>;
  }>
) {
  try {
    await db
      .update(users)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(users.id, userId));
  } catch (error) {
    console.error('Failed to update user core fields:', error);
    throw new Error('Could not save your progress.', { cause: error });
  }
}

export async function upsertDayLog(userId: number, day: number, hours: number, notes: string) {
  try {
    await db
      .insert(dayLogs)
      .values({ userId, day, hours, notes, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [dayLogs.userId, dayLogs.day],
        set: { hours, notes, updatedAt: new Date() },
      });
  } catch (error) {
    console.error('Failed to save day log:', error);
    throw new Error('Could not save your day reflection log.', { cause: error });
  }
}

export async function createCustomHabit(
  userId: number,
  name: string,
  target: string,
  xp: number
) {
  try {
    const [inserted] = await db
      .insert(habits)
      .values({
        userId,
        name: name.trim(),
        target: target.trim() || 'Daily',
        xp,
        active: true,
        isCustom: true,
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Failed to add custom habit:', error);
    throw new Error('Could not add custom habit.', { cause: error });
  }
}

export async function setHabitActive(userId: number, habitId: number, active: boolean) {
  try {
    await db
      .update(habits)
      .set({ active })
      .where(and(eq(habits.id, habitId), eq(habits.userId, userId)));
  } catch (error) {
    console.error('Failed to toggle habit active state:', error);
    throw new Error('Could not update habit.', { cause: error });
  }
}

export async function removeHabit(userId: number, habitId: number) {
  try {
    await db.delete(habits).where(and(eq(habits.id, habitId), eq(habits.userId, userId)));
  } catch (error) {
    console.error('Failed to delete habit:', error);
    throw new Error('Could not delete habit.', { cause: error });
  }
}

export async function upsertSkillProgress(
  userId: number,
  skillId: number,
  patch: Partial<{ learned: boolean; lab: boolean; loud: boolean; conf: number; gate?: SkillGate }>
) {
  try {
    const base = INITIAL_SKILLS.find((s) => s.id === skillId);
    const existing = await db
      .select()
      .from(userSkills)
      .where(and(eq(userSkills.userId, userId), eq(userSkills.skillId, skillId)))
      .limit(1);

    const current = existing[0] ?? {
      learned: base?.learned ?? false,
      lab: base?.lab ?? false,
      loud: base?.loud ?? false,
      conf: base?.conf ?? 1,
    };

    const next = {
      learned: patch.learned ?? current.learned,
      lab: patch.lab ?? current.lab,
      loud: patch.loud ?? current.loud,
      conf: patch.conf ?? current.conf,
    };

    await db
      .insert(userSkills)
      .values({ userId, skillId, ...next })
      .onConflictDoUpdate({
        target: [userSkills.userId, userSkills.skillId],
        set: next,
      });
  } catch (error) {
    console.error('Failed to update skill node:', error);
    throw new Error('Could not update skill progress.', { cause: error });
  }
}

export async function upsertProjectProgress(
  userId: number,
  projectId: number,
  repoUrl: string,
  steps: boolean[]
) {
  try {
    await db
      .insert(userProjects)
      .values({ userId, projectId, repoUrl, steps })
      .onConflictDoUpdate({
        target: [userProjects.userId, userProjects.projectId],
        set: { repoUrl, steps },
      });
  } catch (error) {
    console.error('Failed to update project progress:', error);
    throw new Error('Could not save project progress.', { cause: error });
  }
}

export async function createJobApplication(
  userId: number,
  job: Omit<JobApplication, 'id'>
) {
  try {
    const [inserted] = await db
      .insert(jobApplications)
      .values({
        userId,
        company: job.company,
        role: job.role,
        location: job.location,
        source: job.source,
        appliedDate: job.appliedDate,
        status: job.status,
        notes: job.notes,
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Failed to create job application:', error);
    throw new Error('Could not save job application.', { cause: error });
  }
}

export async function setJobApplicationStatus(userId: number, jobId: number, status: JobStatus) {
  try {
    await db
      .update(jobApplications)
      .set({ status })
      .where(and(eq(jobApplications.id, jobId), eq(jobApplications.userId, userId)));
  } catch (error) {
    console.error('Failed to update job status:', error);
    throw new Error('Could not update job status.', { cause: error });
  }
}

export async function removeJobApplication(userId: number, jobId: number) {
  try {
    await db
      .delete(jobApplications)
      .where(and(eq(jobApplications.id, jobId), eq(jobApplications.userId, userId)));
  } catch (error) {
    console.error('Failed to delete job application:', error);
    throw new Error('Could not delete job application.', { cause: error });
  }
}

export async function upsertWeeklyReview(userId: number, review: WeeklyReview) {
  try {
    await db
      .insert(weeklyReviews)
      .values({
        userId,
        week: review.week,
        label: review.label,
        wins: review.wins,
        blocker: review.blocker,
        nextPriority: review.nextPriority,
        hoursLogged: review.hoursLogged,
        savedAt: review.savedAt,
      })
      .onConflictDoUpdate({
        target: [weeklyReviews.userId, weeklyReviews.week],
        set: {
          label: review.label,
          wins: review.wins,
          blocker: review.blocker,
          nextPriority: review.nextPriority,
          hoursLogged: review.hoursLogged,
          savedAt: review.savedAt,
        },
      });
  } catch (error) {
    console.error('Failed to save weekly review:', error);
    throw new Error('Could not save Sunday review.', { cause: error });
  }
}

export async function resetUserTrackerData(userId: number, uid: string, email: string) {
  try {
    await Promise.all([
      db.delete(dayLogs).where(eq(dayLogs.userId, userId)),
      db.delete(habits).where(eq(habits.userId, userId)),
      db.delete(userSkills).where(eq(userSkills.userId, userId)),
      db.delete(userProjects).where(eq(userProjects.userId, userId)),
      db.delete(jobApplications).where(eq(jobApplications.userId, userId)),
      db.delete(weeklyReviews).where(eq(weeklyReviews.userId, userId)),
    ]);

    await db
      .update(users)
      .set({
        xp: 1250,
        activeDay: 8,
        completedDays: [1, 2, 3, 4, 5, 6, 7],
        completedHabitsToday: [],
        jobChecklist: {
          resume_bullets: true,
          github_pinned: false,
          linkedin_headline: true,
          star_stories: false,
          mock_walkthrough: false,
        },
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return await getFullTrackerState(uid, email);
  } catch (error) {
    console.error('Failed to reset user data:', error);
    throw new Error('Could not reset tracker data.', { cause: error });
  }
}

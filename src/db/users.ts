import { eq } from 'drizzle-orm';
import {
  INITIAL_HABITS,
  INITIAL_JOBS,
  INITIAL_PROJECTS,
  INITIAL_SKILLS,
  INITIAL_WEEKLY_REVIEWS,
} from '../data/curriculum.ts';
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

const INITIAL_DAY_LOGS = [
  { day: 1, hours: 2.5, notes: 'Installed VirtualBox, Windows 11 Eval, Ubuntu 24.04, and Wireshark. Clean baseline snapshots saved.' },
  { day: 2, hours: 2.5, notes: 'Captured live DNS/TLS session in Wireshark. Extracted top 12 queried domains + 2 filter screenshots.' },
  { day: 3, hours: 2.0, notes: 'Completed 20 CIDR subnetting drills (/24, /26, /28) and mapped OSI Layer 2–7 headers.' },
  { day: 4, hours: 2.5, notes: 'Wrote own-word summary of DNS, DHCP DORA, HTTP/HTTPS, and top 15 ports.' },
  { day: 5, hours: 2.5, notes: 'Cleared OverTheWire Bandit levels 0–10; practiced chmod, find, and file inspection.' },
  { day: 6, hours: 2.5, notes: 'Used grep/awk/sort/uniq on sample auth.log and audited active sockets with ss -tulnp.' },
  { day: 7, hours: 2.5, notes: 'Explored Windows local users/groups, services.msc, and Security/System Event Viewer logs.' },
  { day: 8, hours: 2.0, notes: 'Installed Sysmon with SwiftOnSecurity XML. Triggered 5 failed RDP logins and verified Event 4625 followed by 4624.' },
];

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const cleanName = displayName?.trim() || email.split('@')[0] || 'SOC Operator';
    const [user] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: cleanName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    // Seed baseline tracker data for newly provisioned users if they have no habits yet
    const existingHabits = await db
      .select({ id: habits.id })
      .from(habits)
      .where(eq(habits.userId, user.id))
      .limit(1);

    if (existingHabits.length === 0) {
      const insertedHabits = await db
        .insert(habits)
        .values(
          INITIAL_HABITS.map((h) => ({
            userId: user.id,
            name: h.name,
            target: h.target,
            xp: h.xp,
            active: h.active,
            isCustom: false,
          }))
        )
        .returning({ id: habits.id });

      // Mark 1st, 2nd, and 4th default habits completed today to match starter state
      const starterDoneHabitIds = [
        insertedHabits[0]?.id,
        insertedHabits[1]?.id,
        insertedHabits[3]?.id,
      ].filter((id): id is number => typeof id === 'number');

      await db
        .update(users)
        .set({ completedHabitsToday: starterDoneHabitIds })
        .where(eq(users.id, user.id));

      await db
        .insert(dayLogs)
        .values(INITIAL_DAY_LOGS.map((l) => ({ userId: user.id, ...l })))
        .onConflictDoNothing();

      await db
        .insert(userSkills)
        .values(
          INITIAL_SKILLS.map((s) => ({
            userId: user.id,
            skillId: s.id,
            learned: s.learned,
            lab: s.lab,
            loud: s.loud,
            conf: s.conf,
          }))
        )
        .onConflictDoNothing();

      await db
        .insert(userProjects)
        .values(
          INITIAL_PROJECTS.map((p) => ({
            userId: user.id,
            projectId: p.id,
            repoUrl: p.repoUrl,
            steps: p.steps.map((st) => st.done),
          }))
        )
        .onConflictDoNothing();

      await db.insert(jobApplications).values(
        INITIAL_JOBS.map((j) => ({
          userId: user.id,
          company: j.company,
          role: j.role,
          location: j.location,
          source: j.source,
          appliedDate: j.appliedDate,
          status: j.status,
          notes: j.notes,
        }))
      );

      await db
        .insert(weeklyReviews)
        .values(
          INITIAL_WEEKLY_REVIEWS.map((r) => ({
            userId: user.id,
            week: r.week,
            label: r.label,
            wins: r.wins,
            blocker: r.blocker,
            nextPriority: r.nextPriority,
            hoursLogged: r.hoursLogged,
            savedAt: r.savedAt,
          }))
        )
        .onConflictDoNothing();
    }

    return user;
  } catch (error) {
    console.error('Database user provisioning failed:', error);
    throw new Error('Unable to initialize your account profile right now.', { cause: error });
  }
}

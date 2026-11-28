import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Alex Rivera'),
  xp: integer('xp').notNull().default(1250),
  activeDay: integer('active_day').notNull().default(8),
  completedDays: jsonb('completed_days').$type<number[]>().notNull().default([1, 2, 3, 4, 5, 6, 7]),
  completedHabitsToday: jsonb('completed_habits_today').$type<number[]>().notNull().default([1, 2, 4]),
  jobChecklist: jsonb('job_checklist')
    .$type<Record<string, boolean>>()
    .notNull()
    .default({
      resume_bullets: true,
      github_pinned: false,
      linkedin_headline: true,
      star_stories: false,
      mock_walkthrough: false,
    }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const dayLogs = pgTable(
  'day_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    day: integer('day').notNull(),
    hours: real('hours').notNull().default(2.5),
    notes: text('notes').notNull().default(''),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('day_logs_user_day_idx').on(table.userId, table.day)]
);

export const habits = pgTable('habits', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  target: text('target').notNull().default('Daily'),
  xp: integer('xp').notNull().default(25),
  active: boolean('active').notNull().default(true),
  isCustom: boolean('is_custom').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userSkills = pgTable(
  'user_skills',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    skillId: integer('skill_id').notNull(),
    learned: boolean('learned').notNull().default(false),
    lab: boolean('lab').notNull().default(false),
    loud: boolean('loud').notNull().default(false),
    conf: integer('conf').notNull().default(1),
  },
  (table) => [uniqueIndex('user_skills_user_skill_idx').on(table.userId, table.skillId)]
);

export const userProjects = pgTable(
  'user_projects',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    projectId: integer('project_id').notNull(),
    repoUrl: text('repo_url').notNull().default(''),
    steps: jsonb('steps').$type<boolean[]>().notNull().default([false, false, false]),
  },
  (table) => [uniqueIndex('user_projects_user_project_idx').on(table.userId, table.projectId)]
);

export const jobApplications = pgTable('job_applications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  company: text('company').notNull(),
  role: text('role').notNull(),
  location: text('location').notNull().default('Remote'),
  source: text('source').notNull().default('LinkedIn'),
  appliedDate: text('applied_date').notNull(),
  status: text('status').notNull().default('Applied'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const weeklyReviews = pgTable(
  'weekly_reviews',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    week: integer('week').notNull(),
    label: text('label').notNull(),
    wins: text('wins').notNull(),
    blocker: text('blocker').notNull(),
    nextPriority: text('next_priority').notNull(),
    hoursLogged: real('hours_logged').notNull().default(0),
    savedAt: text('saved_at').notNull(),
  },
  (table) => [uniqueIndex('weekly_reviews_user_week_idx').on(table.userId, table.week)]
);

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  persona: text('persona').notNull().default('soc-mentor'),
  role: text('role').notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  dayLogs: many(dayLogs),
  habits: many(habits),
  skills: many(userSkills),
  projects: many(userProjects),
  jobApplications: many(jobApplications),
  weeklyReviews: many(weeklyReviews),
  chatMessages: many(chatMessages),
}));

export const dayLogsRelations = relations(dayLogs, ({ one }) => ({
  user: one(users, { fields: [dayLogs.userId], references: [users.id] }),
}));

export const habitsRelations = relations(habits, ({ one }) => ({
  user: one(users, { fields: [habits.userId], references: [users.id] }),
}));

export const userSkillsRelations = relations(userSkills, ({ one }) => ({
  user: one(users, { fields: [userSkills.userId], references: [users.id] }),
}));

export const userProjectsRelations = relations(userProjects, ({ one }) => ({
  user: one(users, { fields: [userProjects.userId], references: [users.id] }),
}));

export const jobApplicationsRelations = relations(jobApplications, ({ one }) => ({
  user: one(users, { fields: [jobApplications.userId], references: [users.id] }),
}));

export const weeklyReviewsRelations = relations(weeklyReviews, ({ one }) => ({
  user: one(users, { fields: [weeklyReviews.userId], references: [users.id] }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, { fields: [chatMessages.userId], references: [users.id] }),
}));

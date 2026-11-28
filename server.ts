import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { clearChatHistory, getChatHistory, saveChatMessage } from './src/db/chat.ts';
import {
  createCustomHabit,
  createJobApplication,
  getFullTrackerState,
  removeHabit,
  removeJobApplication,
  resetUserTrackerData,
  setHabitActive,
  setJobApplicationStatus,
  updateUserCoreFields,
  upsertDayLog,
  upsertProjectProgress,
  upsertSkillProgress,
  upsertWeeklyReview,
} from './src/db/tracker.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { type ChatPersonaId, getGeminiClient, getPersonaConfig } from './src/lib/gemini.ts';
import { type AuthRequest, requireAuth } from './src/middleware/auth.ts';
import type { JobStatus } from './src/types/soc50.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_PERSONAS: Set<ChatPersonaId> = new Set([
  'soc-mentor',
  'mock-interviewer',
  'triage-drill',
]);

function parsePersona(raw: unknown): ChatPersonaId {
  if (typeof raw === 'string' && VALID_PERSONAS.has(raw as ChatPersonaId)) {
    return raw as ChatPersonaId;
  }
  return 'soc-mentor';
}

async function runGeminiChatTurn(params: {
  persona: ChatPersonaId;
  history: Array<{ role: 'user' | 'model'; content: string }>;
  message: string;
  trackerContext?: {
    activeDay?: number;
    activeMissionTitle?: string;
    activeMissionDesc?: string;
    readinessPct?: number;
    weakestSkills?: string[];
  };
}): Promise<{ reply: string; model: string }> {
  const ai = getGeminiClient();
  const config = getPersonaConfig(params.persona, params.trackerContext);

  const sdkHistory = params.history.slice(-24).map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.content }],
  }));

  const chat = ai.chats.create({
    model: config.model,
    history: sdkHistory,
    config: {
      systemInstruction: config.systemInstruction,
    },
  });

  const response = await chat.sendMessage({ message: params.message });
  const reply = (response.text ?? '').trim();
  if (!reply) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }
  return { reply, model: config.model };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  // --- Authenticated Cloud SQL Tracker Routes ---

  app.get('/api/tracker/state', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@users.local`;
      const name = typeof req.user!.name === 'string' ? req.user!.name : undefined;
      const trackerState = await getFullTrackerState(uid, email, name);
      res.json(trackerState);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load tracker state';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/tracker/core', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      const body = req.body ?? {};
      const patch: Record<string, unknown> = {};
      if (typeof body.xp === 'number') patch.xp = Math.max(0, Math.floor(body.xp));
      if (typeof body.activeDay === 'number' && body.activeDay >= 1 && body.activeDay <= 50) {
        patch.activeDay = body.activeDay;
      }
      if (Array.isArray(body.completedDays)) patch.completedDays = body.completedDays;
      if (Array.isArray(body.completedHabitsToday)) {
        patch.completedHabitsToday = body.completedHabitsToday;
      }
      if (body.jobChecklist && typeof body.jobChecklist === 'object') {
        patch.jobChecklist = body.jobChecklist;
      }
      if (typeof body.displayName === 'string' && body.displayName.trim()) {
        patch.displayName = body.displayName.trim();
      }
      if (typeof body.email === 'string' && body.email.trim()) {
        patch.email = body.email.trim();
      }

      await updateUserCoreFields(user.id, patch);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update progress';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/tracker/day-logs/:day', requireAuth, async (req: AuthRequest, res) => {
    try {
      const day = Number(req.params.day);
      if (!Number.isInteger(day) || day < 1 || day > 50) {
        return res.status(400).json({ error: 'Invalid day number' });
      }
      const hours = Number(req.body?.hours);
      const notes = typeof req.body?.notes === 'string' ? req.body.notes : '';
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await upsertDayLog(user.id, day, Number.isFinite(hours) ? hours : 0, notes);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save day log';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/tracker/habits', requireAuth, async (req: AuthRequest, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const target = typeof req.body?.target === 'string' ? req.body.target.trim() : 'Daily';
      const xp = Number(req.body?.xp) || 25;
      if (!name) return res.status(400).json({ error: 'Habit name is required' });

      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      const created = await createCustomHabit(user.id, name, target, xp);
      res.status(201).json(created);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create habit';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/tracker/habits/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const habitId = Number(req.params.id);
      if (!Number.isInteger(habitId)) return res.status(400).json({ error: 'Invalid habit ID' });
      const active = Boolean(req.body?.active);
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await setHabitActive(user.id, habitId, active);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update habit';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/tracker/habits/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const habitId = Number(req.params.id);
      if (!Number.isInteger(habitId)) return res.status(400).json({ error: 'Invalid habit ID' });
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await removeHabit(user.id, habitId);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete habit';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/tracker/skills/:skillId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const skillId = Number(req.params.skillId);
      if (!Number.isInteger(skillId) || skillId < 1 || skillId > 18) {
        return res.status(400).json({ error: 'Invalid skill ID' });
      }
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await upsertSkillProgress(user.id, skillId, {
        learned: typeof req.body?.learned === 'boolean' ? req.body.learned : undefined,
        lab: typeof req.body?.lab === 'boolean' ? req.body.lab : undefined,
        loud: typeof req.body?.loud === 'boolean' ? req.body.loud : undefined,
        conf: typeof req.body?.conf === 'number' ? req.body.conf : undefined,
      });
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update skill';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/tracker/projects/:projectId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const projectId = Number(req.params.projectId);
      if (!Number.isInteger(projectId) || projectId < 1 || projectId > 5) {
        return res.status(400).json({ error: 'Invalid project ID' });
      }
      const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
      const steps = Array.isArray(req.body?.steps)
        ? req.body.steps.map((v: unknown) => Boolean(v))
        : [false, false, false];
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await upsertProjectProgress(user.id, projectId, repoUrl, steps);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update project';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/tracker/jobs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const company = typeof req.body?.company === 'string' ? req.body.company.trim() : '';
      const role = typeof req.body?.role === 'string' ? req.body.role.trim() : '';
      if (!company || !role) {
        return res.status(400).json({ error: 'Company and role are required' });
      }
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      const created = await createJobApplication(user.id, {
        company,
        role,
        location: typeof req.body?.location === 'string' ? req.body.location : 'Remote',
        source: typeof req.body?.source === 'string' ? req.body.source : 'LinkedIn',
        appliedDate:
          typeof req.body?.appliedDate === 'string'
            ? req.body.appliedDate
            : new Date().toISOString().slice(0, 10),
        status: (req.body?.status as JobStatus) || 'Applied',
        notes: typeof req.body?.notes === 'string' ? req.body.notes : '',
      });
      res.status(201).json(created);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to log application';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/tracker/jobs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const jobId = Number(req.params.id);
      if (!Number.isInteger(jobId)) return res.status(400).json({ error: 'Invalid job ID' });
      const status = req.body?.status as JobStatus;
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await setJobApplicationStatus(user.id, jobId, status);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update application';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/tracker/jobs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const jobId = Number(req.params.id);
      if (!Number.isInteger(jobId)) return res.status(400).json({ error: 'Invalid job ID' });
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await removeJobApplication(user.id, jobId);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete application';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/tracker/reviews/:week', requireAuth, async (req: AuthRequest, res) => {
    try {
      const week = Number(req.params.week);
      if (!Number.isInteger(week) || week < 1 || week > 10) {
        return res.status(400).json({ error: 'Invalid week number' });
      }
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await upsertWeeklyReview(user.id, {
        week,
        label: String(req.body?.label || `Week ${week}`),
        wins: String(req.body?.wins || ''),
        blocker: String(req.body?.blocker || ''),
        nextPriority: String(req.body?.nextPriority || ''),
        hoursLogged: Number(req.body?.hoursLogged) || 0,
        savedAt: String(
          req.body?.savedAt ||
            new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })
        ),
      });
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save review';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/tracker/reset', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@users.local`;
      const user = await getOrCreateUser(uid, email);
      const freshState = await resetUserTrackerData(user.id, uid, email);
      res.json(freshState);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to reset tracker';
      res.status(500).json({ error: message });
    }
  });

  // --- Authenticated Multi-Turn Gemini Chat (Persisted in Cloud SQL) ---

  app.get('/api/chat/messages', requireAuth, async (req: AuthRequest, res) => {
    try {
      const persona = parsePersona(req.query.persona);
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      const messages = await getChatHistory(user.id, persona);
      res.json({ messages });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load chat history';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/chat/send', requireAuth, async (req: AuthRequest, res) => {
    try {
      const persona = parsePersona(req.body?.persona);
      const userMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (!userMessage) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res
          .status(503)
          .json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
      }

      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      const priorMessages = await getChatHistory(user.id, persona);

      const { reply, model } = await runGeminiChatTurn({
        persona,
        history: priorMessages.map((m) => ({ role: m.role, content: m.content })),
        message: userMessage,
        trackerContext: req.body?.trackerContext,
      });

      const savedUser = await saveChatMessage(user.id, persona, 'user', userMessage);
      const savedModel = await saveChatMessage(user.id, persona, 'model', reply);

      res.json({
        userMessage: savedUser,
        modelMessage: savedModel,
        model,
      });
    } catch (error) {
      console.error('Authenticated Gemini chat error:', error);
      const message =
        error instanceof Error ? error.message : 'Unable to reach Gemini right now.';
      res.status(502).json({ error: message });
    }
  });

  app.delete('/api/chat/messages', requireAuth, async (req: AuthRequest, res) => {
    try {
      const persona = parsePersona(req.query.persona);
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email || `${req.user!.uid}@users.local`
      );
      await clearChatHistory(user.id, persona);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to clear chat';
      res.status(500).json({ error: message });
    }
  });

  // --- Stateless Preview Gemini Chat (No DB access — for signed-out exploration) ---

  app.post('/api/chat/preview', async (req, res) => {
    try {
      const persona = parsePersona(req.body?.persona);
      const userMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

      if (!userMessage) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res
          .status(503)
          .json({ error: 'Gemini API key is not configured in Settings > Secrets.' });
      }

      const history: Array<{ role: 'user' | 'model'; content: string }> = rawHistory
        .filter(
          (m: unknown): m is { role: 'user' | 'model'; content: string } =>
            Boolean(m) &&
            typeof m === 'object' &&
            ((m as { role?: string }).role === 'user' ||
              (m as { role?: string }).role === 'model') &&
            typeof (m as { content?: unknown }).content === 'string'
        )
        .slice(-24);

      const { reply, model } = await runGeminiChatTurn({
        persona,
        history,
        message: userMessage,
        trackerContext: req.body?.trackerContext,
      });

      res.json({ reply, model });
    } catch (error) {
      console.error('Preview Gemini chat error:', error);
      const message =
        error instanceof Error ? error.message : 'Unable to reach Gemini right now.';
      res.status(502).json({ error: message });
    }
  });

  // --- Vite Middleware (Dev) or Static Dist (Prod) ---
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SOC50 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

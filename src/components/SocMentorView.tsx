import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSoc50 } from '../context/Soc50Context';
import { MISSIONS } from '../data/curriculum';
import { ChatMessageItem, ChatPersonaId } from '../types/soc50';

interface PersonaMeta {
  id: ChatPersonaId;
  label: string;
  roleTitle: string;
  modelBadge: string;
  description: string;
  starterPrompts: string[];
}

const PERSONAS: PersonaMeta[] = [
  {
    id: 'soc-mentor',
    label: 'SOC L1 Mentor',
    roleTitle: 'Senior SOC L2 Lab Coach',
    modelBadge: 'Gemini 4 Hydrogen',
    description:
      'Unblocks 30-minute lab roadblocks across Sysmon, Wireshark, Wazuh SIEM, Linux CLI, and your 5 GitHub projects.',
    starterPrompts: [
      'Walk me through verifying Windows Event ID 4625 followed by 4624 in Event Viewer.',
      'What Wireshark display filter isolates suspicious DNS lookups and TLS Client Hellos?',
      'Explain the NIST 800-61 incident response lifecycle in 60 seconds for an L1 interview.',
    ],
  },
  {
    id: 'mock-interviewer',
    label: 'Mock Interviewer',
    roleTitle: 'SOC L1 Hiring Lead',
    modelBadge: 'Gemini 4 Hydrogen',
    description:
      'Runs realistic multi-turn L1 technical & scenario interviews one question at a time with structured feedback.',
    starterPrompts: [
      'Start a SOC Analyst L1 technical mock interview based on my current weakest skills.',
      'Give me a phishing triage scenario and grade how I investigate it step by step.',
      'Quiz me on TCP/UDP, common ports, and DNS troubleshooting like a real hiring manager.',
    ],
  },
  {
    id: 'triage-drill',
    label: 'Quick Triage Drill',
    roleTitle: 'Fast Alert & CLI Drill Coach',
    modelBadge: 'Gemini 3.1 Flash Lite',
    description:
      'Ultra-fast alert classification drills, Event ID flashcards, CIDR subnetting checks, and Linux grep/awk one-liners.',
    starterPrompts: [
      'Give me a rapid True Positive vs False Positive alert triage scenario.',
      'Drill me on 5 must-know Windows Security & Sysmon Event IDs.',
      'Test me with a quick /26 CIDR subnetting calculation.',
    ],
  },
];

function MessageContent({ content }: { content: string }) {
  const segments = useMemo(() => {
    const parts: Array<{ type: 'text' | 'code'; value: string }> = [];
    const regex = /```[\w-]*\n?([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null = regex.exec(content);

    while (match !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', value: content.slice(lastIndex, match.index) });
      }
      parts.push({ type: 'code', value: match[1].trim() });
      lastIndex = regex.lastIndex;
      match = regex.exec(content);
    }

    if (lastIndex < content.length) {
      parts.push({ type: 'text', value: content.slice(lastIndex) });
    }
    return parts;
  }, [content]);

  return (
    <div className="flex flex-col gap-gutter-xs">
      {segments.map((seg, idx) =>
        seg.type === 'code' ? (
          <pre
            key={idx}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-sm font-mono text-mono-sm text-light-on-surface overflow-x-auto whitespace-pre-wrap break-words"
          >
            {seg.value}
          </pre>
        ) : (
          <div key={idx} className="whitespace-pre-wrap break-words leading-relaxed">
            {seg.value.trim()}
          </div>
        )
      )}
    </div>
  );
}

export function SocMentorView() {
  const { user, getIdToken, signInWithGoogle } = useAuth();
  const {
    state,
    readinessPct,
    pendingMentorPrompt,
    consumePendingMentorPrompt,
  } = useSoc50();

  const [activePersona, setActivePersona] = useState<ChatPersonaId>('soc-mentor');
  const [threads, setThreads] = useState<Record<ChatPersonaId, ChatMessageItem[]>>({
    'soc-mentor': [],
    'mock-interviewer': [],
    'triage-drill': [],
  });
  const [input, setInput] = useState('');
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const activeMission = useMemo(
    () => MISSIONS.find((m) => m.day === state.activeDay) ?? MISSIONS[7],
    [state.activeDay]
  );

  const weakestSkills = useMemo(
    () =>
      [...state.skills]
        .filter((s) => s.priority === 'MUST')
        .sort((a, b) => a.conf - b.conf)
        .slice(0, 3)
        .map((s) => s.name),
    [state.skills]
  );

  const personaMeta = PERSONAS.find((p) => p.id === activePersona) ?? PERSONAS[0];
  const currentMessages = threads[activePersona];

  // Pick up quick prompt dispatched from Daily Mission 30-min stuck rule
  useEffect(() => {
    if (pendingMentorPrompt) {
      setActivePersona('soc-mentor');
      setInput(pendingMentorPrompt);
      consumePendingMentorPrompt();
    }
  }, [pendingMentorPrompt, consumePendingMentorPrompt]);

  // Load persisted conversation history for signed-in user
  const loadPersistedThread = useCallback(
    async (persona: ChatPersonaId) => {
      if (!user) return;
      setIsLoadingHistory(true);
      setErrorMessage(null);
      try {
        const token = await getIdToken();
        if (!token) return;
        const res = await fetch(`/api/chat/messages?persona=${encodeURIComponent(persona)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not load conversation history.');
        }
        const data = (await res.json()) as { messages: ChatMessageItem[] };
        setThreads((prev) => ({ ...prev, [persona]: data.messages || [] }));
      } catch (err) {
        console.error('Failed to fetch chat history:', err);
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to load conversation history right now.'
        );
      } finally {
        setIsLoadingHistory(false);
      }
    },
    [user, getIdToken]
  );

  useEffect(() => {
    if (user) {
      void loadPersistedThread(activePersona);
    }
  }, [user, activePersona, loadPersistedThread]);

  // Smooth auto-scroll when thread updates
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length, isSending]);

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isSending) return;

    setErrorMessage(null);
    setInput('');
    setIsSending(true);

    const optimisticUserMsg: ChatMessageItem = {
      id: `temp-${Date.now()}`,
      persona: activePersona,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const historyBeforeSend = currentMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setThreads((prev) => ({
      ...prev,
      [activePersona]: [...prev[activePersona], optimisticUserMsg],
    }));

    const trackerContext = {
      activeDay: state.activeDay,
      activeMissionTitle: activeMission.title,
      activeMissionDesc: activeMission.desc,
      readinessPct,
      weakestSkills,
    };

    try {
      if (user) {
        const token = await getIdToken();
        const res = await fetch('/api/chat/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            persona: activePersona,
            message: trimmed,
            trackerContext,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Could not reach SOC Mentor right now.');
        }
        setThreads((prev) => ({
          ...prev,
          [activePersona]: [
            ...prev[activePersona].filter((m) => m.id !== optimisticUserMsg.id),
            data.userMessage,
            data.modelMessage,
          ],
        }));
      } else {
        const res = await fetch('/api/chat/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            persona: activePersona,
            message: trimmed,
            history: historyBeforeSend,
            trackerContext,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Could not reach SOC Mentor right now.');
        }
        const modelMsg: ChatMessageItem = {
          id: `model-${Date.now()}`,
          persona: activePersona,
          role: 'model',
          content: data.reply,
          createdAt: new Date().toISOString(),
        };
        setThreads((prev) => ({
          ...prev,
          [activePersona]: [...prev[activePersona], modelMsg],
        }));
      }
    } catch (err) {
      // Roll back optimistic user message and restore draft input so nothing is lost
      setThreads((prev) => ({
        ...prev,
        [activePersona]: prev[activePersona].filter((m) => m.id !== optimisticUserMsg.id),
      }));
      setInput(trimmed);
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to send message. Please try again.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleClearThread = async () => {
    setErrorMessage(null);
    setThreads((prev) => ({ ...prev, [activePersona]: [] }));
    if (!user) return;
    try {
      const token = await getIdToken();
      if (!token) return;
      await fetch(`/api/chat/messages?persona=${encodeURIComponent(activePersona)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      setErrorMessage('Could not clear saved thread right now.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
      {/* Left Column (8 cols): Scrollable Multi-Turn Chat Thread & Composer */}
      <article className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-md flex flex-col overflow-hidden min-h-[600px] lg:h-[calc(100vh-148px)]">
        {/* Persona Selector Header */}
        <header className="p-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm bg-light-surface-container-low">
          <div
            className="flex flex-wrap items-center gap-gutter-xs"
            role="tablist"
            aria-label="Mentor chatbot persona"
          >
            {PERSONAS.map((persona) => {
              const selected = activePersona === persona.id;
              return (
                <button
                  key={persona.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActivePersona(persona.id);
                    setErrorMessage(null);
                  }}
                  className={`px-gutter-sm py-gutter-xs rounded font-label text-label-sm transition-colors duration-state-change whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    selected
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                  }`}
                >
                  {persona.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <span className="font-mono text-mono-sm text-light-on-surface-variant hidden sm:inline">
              {personaMeta.modelBadge}
            </span>
            {currentMessages.length > 0 && (
              <button
                type="button"
                onClick={handleClearThread}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-error hover:border-light-error font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  delete_sweep
                </span>
                <span>Clear</span>
              </button>
            )}
          </div>
        </header>

        {/* Sign-in Prompt Strip when browsing signed-out */}
        {!user && (
          <div className="px-gutter-md py-gutter-sm bg-light-secondary-container/40 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-light-on-secondary-container">
              Sign in with Google to keep your conversation history and 50-day progress synced across devices.
            </span>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="shrink-0 bg-light-primary text-light-on-primary px-gutter-sm py-gutter-xs rounded font-label text-label-sm hover:bg-light-primary-container transition-colors duration-state-change"
            >
              Sign in with Google
            </button>
          </div>
        )}

        {/* Scrollable Message Thread */}
        <div
          className="flex-1 overflow-y-auto p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md"
          role="log"
          aria-live="polite"
          aria-label="SOC Mentor conversation thread"
        >
          {isLoadingHistory ? (
            <div className="flex flex-col gap-gutter-sm py-gutter-md">
              <div className="h-14 w-3/4 rounded bg-light-surface-container-low animate-pulse" />
              <div className="h-20 w-5/6 rounded bg-light-surface-container-low animate-pulse self-end" />
            </div>
          ) : currentMessages.length === 0 ? (
            <div className="my-auto flex flex-col items-start gap-gutter-md max-w-xl">
              <div className="w-10 h-10 rounded bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  forum
                </span>
              </div>
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  {personaMeta.roleTitle}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                  {personaMeta.description}
                </p>
              </div>

              <div className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Quick starters for Day {String(state.activeDay).padStart(2, '0')}
                </span>
                {personaMeta.starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="text-left p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary hover:bg-light-surface-container font-body text-body-md text-light-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            currentMessages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[88%] ${
                    isUser ? 'self-end items-end' : 'self-start items-start'
                  }`}
                >
                  <div className="font-mono text-mono-sm text-light-outline mb-1">
                    {isUser ? state.profile.name : personaMeta.label}
                  </div>
                  <div
                    className={`rounded-md p-gutter-md font-body text-body-md ${
                      isUser
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface'
                    }`}
                  >
                    <MessageContent content={msg.content} />
                  </div>
                </div>
              );
            })
          )}

          {isSending && (
            <div className="self-start flex items-center gap-gutter-sm bg-light-surface-container-low border border-light-outline-variant rounded-md px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant">
              <span className="material-symbols-outlined text-title-md animate-spin" aria-hidden="true">
                progress_activity
              </span>
              <span>{personaMeta.label} is drafting a response...</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded border border-light-error bg-light-error-container text-light-on-error-container p-gutter-sm font-body text-body-md"
            >
              {errorMessage}
            </div>
          )}

          <div ref={threadEndRef} />
        </div>

        {/* Message Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="p-gutter-md border-t border-light-outline-variant bg-light-surface-container-lowest flex items-end gap-gutter-sm"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            placeholder={`Ask ${personaMeta.label} about Day ${String(state.activeDay).padStart(2, '0')}, logs, filters, or interview answers...`}
            aria-label="Message SOC Mentor"
            className="flex-1 resize-none rounded border border-light-outline-variant bg-light-surface-container-low p-3 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="shrink-0 inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-3 rounded font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              send
            </span>
            <span>Send</span>
          </button>
        </form>
      </article>

      {/* Right Column (4 cols): Live Context & Mission Unblockers */}
      <div className="lg:col-span-4 flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* Live Mission Context Card */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Shared Tracker Context
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              The mentor automatically sees your active day and lowest-confidence skills.
            </p>
          </header>

          <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
            <div className="font-mono text-mono-sm text-light-primary">
              ACTIVE BLOCK · DAY {String(state.activeDay).padStart(2, '0')}
            </div>
            <div className="font-title text-title-md text-light-on-surface">
              {activeMission.title}
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {activeMission.desc}
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="font-label text-label-sm text-light-on-surface-variant">
              Weakest MUST Skills in Context
            </div>
            {weakestSkills.map((name) => (
              <div
                key={name}
                className="font-body text-body-md text-light-on-surface py-1.5 px-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant"
              >
                {name}
              </div>
            ))}
          </div>
        </article>

        {/* One-Click Unblockers */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            30-Min Unblockers
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Trigger a focused prompt for today&apos;s block.
          </p>

          <button
            type="button"
            onClick={() =>
              void sendMessage(
                `I am working on ${activeMission.title}. Give me a clean step-by-step checklist to produce today's proof-of-work output.`
              )
            }
            disabled={isSending}
            className="text-left p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-lg text-light-on-surface transition-colors duration-state-change"
          >
            Step-by-step guide for Day {String(state.activeDay).padStart(2, '0')}
          </button>

          <button
            type="button"
            onClick={() => {
              setActivePersona('mock-interviewer');
              void sendMessage(
                `Ask me 1 realistic SOC L1 interview question about ${weakestSkills[0] || 'SIEM alert triage'}.`
              );
            }}
            disabled={isSending}
            className="text-left p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-lg text-light-on-surface transition-colors duration-state-change"
          >
            Quiz me on my #1 weakest skill
          </button>

          <button
            type="button"
            onClick={() => {
              setActivePersona('soc-mentor');
              const notes = state.dayLogs[state.activeDay]?.notes || '';
              void sendMessage(
                notes
                  ? `Review my reflection notes for ${activeMission.title} and suggest 1 way to sharpen them for an interview:\n\n"${notes}"`
                  : `How should I structure my reflection notes and proof output for ${activeMission.title}?`
              );
            }}
            disabled={isSending}
            className="text-left p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-lg text-light-on-surface transition-colors duration-state-change"
          >
            Review my Day {String(state.activeDay).padStart(2, '0')} reflection log
          </button>
        </article>
      </div>
    </div>
  );
}

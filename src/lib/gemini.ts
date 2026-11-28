import { GoogleGenAI } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export type ChatPersonaId = 'soc-mentor' | 'mock-interviewer' | 'triage-drill';

export interface PersonaConfig {
  id: ChatPersonaId;
  model: string;
  systemInstruction: string;
}

export function getPersonaConfig(
  persona: ChatPersonaId,
  trackerContext?: {
    activeDay?: number;
    activeMissionTitle?: string;
    activeMissionDesc?: string;
    readinessPct?: number;
    weakestSkills?: string[];
  }
): PersonaConfig {
  const contextBlock = trackerContext
    ? `\n\nLearner's live SOC50 tracker context:\n- Active Day: Day ${trackerContext.activeDay ?? 8} (${trackerContext.activeMissionTitle ?? 'Sysmon & Failed Logins'})\n- Objective: ${trackerContext.activeMissionDesc ?? 'Hands-on SOC L1 lab block'}\n- Overall 50-Day Readiness: ${trackerContext.readinessPct ?? 14}%\n- Current Weakest MUST Skills: ${(trackerContext.weakestSkills && trackerContext.weakestSkills.length > 0 ? trackerContext.weakestSkills.join(', ') : 'SIEM, NIST IR, Windows Event Viewer')}`
    : '';

  switch (persona) {
    case 'mock-interviewer':
      return {
        id: 'mock-interviewer',
        model: 'gemini-4-hydrogen',
        systemInstruction:
          'You are a pragmatic SOC L2 Lead conducting a realistic SOC Analyst L1 technical and scenario interview. Ask ONE clear question at a time (networking, Windows Event IDs, Sysmon, phishing headers, Wireshark, SIEM triage, or NIST IR). After the candidate answers, give concise constructive feedback (what was accurate, what was missing, and a 1-5 readiness score), then ask a natural follow-up question. Keep responses under 220 words unless asked for a deep dive.' +
          contextBlock,
      };
    case 'triage-drill':
      return {
        id: 'triage-drill',
        model: 'gemini-3.1-flash-lite',
        systemInstruction:
          'You are a fast-paced SOC L1 Flashcard & Triage Drill Coach. Give ultra-concise, accurate answers for Event IDs, Wireshark display filters, Linux CLI one-liners, common ports, CIDR subnetting, and quick alert triage steps. When the user asks for a drill, present a crisp 2-3 line alert snippet and ask them to classify True Positive vs False Positive and name the next check. Keep replies short and punchy.' +
          contextBlock,
      };
    case 'soc-mentor':
    default:
      return {
        id: 'soc-mentor',
        model: 'gemini-4-hydrogen',
        systemInstruction:
          'You are the SOC50 L1 Mentor — a calm, senior SOC Analyst L2/L3 engineer helping a learner become job-ready for SOC Analyst L1 roles in 50 days. Respect the 30-Minute Stuck Rule: give concrete, actionable unblocking steps, exact lab commands/filters (Wireshark, Sysmon, Event Viewer, Linux CLI, Wazuh/KQL, Python), and explain the "why" clearly so the learner can explain it out loud in interviews. Keep formatting clean with short steps and code blocks when useful.' +
          contextBlock,
      };
  }
}

import { and, asc, eq } from 'drizzle-orm';
import type { ChatPersonaId } from '../lib/gemini.ts';
import { db } from './index.ts';
import { chatMessages } from './schema.ts';

export interface StoredChatMessage {
  id: number;
  persona: ChatPersonaId;
  role: 'user' | 'model';
  content: string;
  createdAt: string;
}

export async function getChatHistory(
  userId: number,
  persona: ChatPersonaId
): Promise<StoredChatMessage[]> {
  try {
    const rows = await db
      .select()
      .from(chatMessages)
      .where(and(eq(chatMessages.userId, userId), eq(chatMessages.persona, persona)))
      .orderBy(asc(chatMessages.id));

    return rows.map((r) => ({
      id: r.id,
      persona: r.persona as ChatPersonaId,
      role: r.role === 'model' ? 'model' : 'user',
      content: r.content,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Failed to fetch chat history:', error);
    throw new Error('Could not load conversation history.', { cause: error });
  }
}

export async function saveChatMessage(
  userId: number,
  persona: ChatPersonaId,
  role: 'user' | 'model',
  content: string
): Promise<StoredChatMessage> {
  try {
    const [inserted] = await db
      .insert(chatMessages)
      .values({ userId, persona, role, content })
      .returning();

    return {
      id: inserted.id,
      persona: inserted.persona as ChatPersonaId,
      role: inserted.role === 'model' ? 'model' : 'user',
      content: inserted.content,
      createdAt: inserted.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('Failed to save chat message:', error);
    throw new Error('Could not save chat message.', { cause: error });
  }
}

export async function clearChatHistory(userId: number, persona: ChatPersonaId): Promise<void> {
  try {
    await db
      .delete(chatMessages)
      .where(and(eq(chatMessages.userId, userId), eq(chatMessages.persona, persona)));
  } catch (error) {
    console.error('Failed to clear chat history:', error);
    throw new Error('Could not clear conversation history.', { cause: error });
  }
}

import { z } from "zod";

export interface Message {
  id: string;
  matchId: string;
  senderId: string;
  body: string;
  sentAt: string;
  /** True when the signed-in user sent it. */
  mine: boolean;
}

/** Mirrors MessageRequest on the backend: 1–1000 characters, trimmed. */
export const messageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write a message first")
    .max(1000, "Messages can be at most 1000 characters"),
});

export type MessageForm = z.infer<typeof messageSchema>;

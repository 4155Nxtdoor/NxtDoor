import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import type { Message } from "../types/messages";
import { ApiError, apiRequest } from "./client";

/** How often an open chat checks for new messages (agreed in the Week 4 plan). */
export const POLL_INTERVAL_MS = 3000;

/** The whole conversation for a match, oldest first. */
export function getMessages(matchId: string, token: string) {
  return apiRequest<Message[]>(
    `/matches/${encodeURIComponent(matchId)}/messages`,
    { token },
  );
}

export function sendMessage(matchId: string, body: string, token: string) {
  return apiRequest<Message>(
    `/matches/${encodeURIComponent(matchId)}/messages`,
    { method: "POST", body: { body }, token },
  );
}

/** Loads a conversation and polls it every 3 seconds while the chat is open. */
export function useConversation(matchId: string) {
  const { token, email } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["messages", email, matchId] as const;

  const requireToken = () => {
    if (!token) {
      throw new ApiError(401, "Please log in to chat.");
    }
    return token;
  };

  const query = useQuery({
    queryKey,
    enabled: Boolean(token),
    queryFn: () => getMessages(matchId, requireToken()),
    // Stop polling once the backend says the conversation doesn't exist (404).
    refetchInterval: (current) =>
      current.state.error instanceof ApiError &&
      current.state.error.status === 404
        ? false
        : POLL_INTERVAL_MS,
    // Only poll while the tab is visible; refocusing refetches straight away.
    refetchIntervalInBackground: false,
  });

  const send = useMutation({
    mutationFn: (body: string) => sendMessage(matchId, body, requireToken()),
    onSuccess: async (message) => {
      // A poll that started before this send could land afterwards with an older list
      // and briefly hide the new message, so drop any poll still in flight.
      await queryClient.cancelQueries({ queryKey });
      // Show the sent message right away instead of waiting for the next poll.
      queryClient.setQueryData<Message[]>(queryKey, (messages = []) =>
        messages.some((existing) => existing.id === message.id)
          ? messages
          : [...messages, message],
      );
    },
  });

  return { query, send };
}

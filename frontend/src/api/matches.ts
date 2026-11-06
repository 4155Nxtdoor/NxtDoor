import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import type { Match } from "../types/matches";
import { ApiError, apiRequest } from "./client";

/** The signed-in user's matches, newest first. */
export function getMatches(token: string) {
  return apiRequest<Match[]>("/matches", { token });
}

/** Shares the ["matches", email] key that a swipe invalidates. */
export function useMatches() {
  const { token, email } = useAuth();

  return useQuery({
    queryKey: ["matches", email] as const,
    enabled: Boolean(token),
    queryFn: () => {
      if (!token) {
        throw new ApiError(401, "Please log in to see your matches.");
      }
      return getMatches(token);
    },
  });
}

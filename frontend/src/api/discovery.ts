import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import type { SwipeRequest, SwipeResult } from "../types/matches";
import type { Profile } from "../types/profile";
import { ApiError, apiRequest } from "./client";

/** The next student to discover, or null (204) when there's nobody left. */
export function getNextProfile(token: string) {
  return apiRequest<Profile | null>("/discover", { token });
}

/** Submit a like or pass. */
export function submitSwipe(values: SwipeRequest, token: string) {
  return apiRequest<SwipeResult>("/swipes", {
    method: "POST",
    body: values,
    token,
  });
}

export function useDiscovery() {
  const { token, email } = useAuth();
  const queryClient = useQueryClient();

  const queryKey = ["discover", email] as const;

  const requireToken = () => {
    if (!token) {
      throw new ApiError(401, "Please log in to discover students.");
    }
    return token;
  };

  const query = useQuery({
    queryKey,
    enabled: Boolean(token),
    queryFn: () => getNextProfile(requireToken()),
    // Discovery is random, so refetching would swap the person on screen.
    // Only fetch a new profile after a swipe.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const swipe = useMutation({
    mutationFn: (values: SwipeRequest) => submitSwipe(values, requireToken()),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey,
      });

      await queryClient.invalidateQueries({
        queryKey: ["matches", email],
      });
    },
  });

  return { query, swipe };
}

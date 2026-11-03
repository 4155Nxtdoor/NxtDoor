
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import type { Profile } from "../types/profile";
import { ApiError, apiRequest } from "./client";

interface SwipeRequest {
  targetUserId: string;
  liked: boolean;
}

interface SwipeResponse {
  matched: boolean;
  match: {
    id: string;
  } | null;
}

// Get the next student to discover
export function getNextProfile(token: string) {
  return apiRequest<Profile | null>("/discover", { token });
}

// Submit a like or pass
export function submitSwipe(
  values: SwipeRequest,
  token: string
) {
  return apiRequest<SwipeResponse>("/swipes", {
    method: "POST",
    body: values,
    token,
  });
}

// React Query hooks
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
  });

  const swipe = useMutation({
    mutationFn: (values: SwipeRequest) =>
      submitSwipe(values, requireToken()),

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

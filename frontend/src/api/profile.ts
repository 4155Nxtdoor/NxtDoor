import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import type { Profile, ProfileRequest } from "../types/profile";
import { ApiError, apiRequest } from "./client";

export function getProfile(token: string) {
    return apiRequest<Profile>("/profile", { token });
}

export function saveProfile(values: ProfileRequest, token: string) {
    return apiRequest<Profile>("/profile", {
        method: "PUT",
        body: values,
        token,
    });
}

export function uploadProfilePhoto(photo: File, token: string) {
    const body = new FormData();
    body.append("photo", photo);

    return apiRequest<Profile>("/profile/photos", {
        method: "POST",
        body,
        token,
    });
}

export function deleteProfilePhoto(url: string, token: string) {
    return apiRequest<Profile>(
        `/profile/photos?url=${encodeURIComponent(url)}`,
        {
            method: "DELETE",
            token,
        },
    );
}

export function useProfile() {
    const { token, email } = useAuth();
    const queryClient = useQueryClient();
    const queryKey = ["profile", email] as const;

    const requireToken = () => {
        if (!token) {
            throw new ApiError(401, "Please log in to edit your profile.");
        }
        return token;
    };

    const query = useQuery({
        queryKey,
        enabled: Boolean(token),
        queryFn: async () => {
            try {
                return await getProfile(requireToken());
            } catch (error) {
                if (error instanceof ApiError && error.status === 404) {
                    return null;
                }
                throw error;
            }
        },
    });

    const mutationOptions = {
        onMutate: () => queryClient.cancelQueries({ queryKey }),
        onSuccess: async (profile: Profile) => {
            await queryClient.cancelQueries({ queryKey });
            queryClient.setQueryData(queryKey, profile);
        },
    };

    const save = useMutation({
        mutationFn: (values: ProfileRequest) =>
            saveProfile(values, requireToken()),
        ...mutationOptions,
    });

    const upload = useMutation({
        mutationFn: (photo: File) =>
            uploadProfilePhoto(photo, requireToken()),
        ...mutationOptions,
    });

    const remove = useMutation({
        mutationFn: (url: string) =>
            deleteProfilePhoto(url, requireToken()),
        ...mutationOptions,
    });

    return { query, save, upload, remove };
}
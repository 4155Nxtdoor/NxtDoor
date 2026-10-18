export interface Profile {
    id: string;
    userId: string;
    name: string;
    bio: string | null;
    interests: string[];
    photoUrls: string[];
}

export interface ProfileRequest {
    name: string;
    bio: string;
    interests: string[];
}

export const MAX_PROFILE_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
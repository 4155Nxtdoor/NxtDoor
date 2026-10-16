import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Profile, ProfileRequest } from "../types/profile";
import { Button } from "./Button";
import { TextField } from "./TextField";

function parseInterests(value: string): string[] {
    const seen = new Set<string>();

    return value
        .split(",")
        .map((interest) => interest.trim())
        .filter((interest) => {
            const key = interest.toLowerCase();

            if (!interest || seen.has(key)) return false;

            seen.add(key);
            return true;
        });
}

const profileFormSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Enter your name")
        .max(100, "Name must be at most 100 characters"),

    bio: z.string().max(500, "Bio must be at most 500 characters"),

    interests: z.string().superRefine((value, context) => {
        const interests = parseInterests(value);

        if (interests.length > 10) {
            context.addIssue({
                code: "custom",
                message: "Choose at most 10 different interests",
            });
        }

        if (interests.some((interest) => interest.length > 50)) {
            context.addIssue({
                code: "custom",
                message: "Each interest must be at most 50 characters",
            });
        }
    }),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

interface ProfileFormProps {
    profile: Profile | null;
    onSave: (values: ProfileRequest) => Promise<void>;
    saving: boolean;
}

function valuesFromProfile(profile: Profile | null): ProfileFormValues {
    return {
        name: profile?.name ?? "",
        bio: profile?.bio ?? "",
        interests: profile?.interests.join(", ") ?? "",
    };
}

export function ProfileForm({
    profile,
    onSave,
    saving,
}: ProfileFormProps) {
    const form = useForm<ProfileFormValues>({
        resolver: zodResolver(profileFormSchema),
        defaultValues: valuesFromProfile(profile),
    });

    const { errors, isDirty, isSubmitting } = form.formState;
    const { reset } = form;
    const bioId = useId();
    const busy = saving || isSubmitting;

    const profileId = profile?.id ?? null;
    const incomingValues = valuesFromProfile(profile);
    const incomingKey = JSON.stringify(incomingValues);
    const lastProfile = useRef({
        id: profileId,
        key: incomingKey,
    });

    useEffect(() => {
        const identityChanged = lastProfile.current.id !== profileId;

        if (
            identityChanged ||
            (lastProfile.current.key !== incomingKey && !isDirty)
        ) {
            reset(JSON.parse(incomingKey) as ProfileFormValues);
            lastProfile.current = {
                id: profileId,
                key: incomingKey,
            };
        }
    }, [incomingKey, isDirty, profileId, reset]);

    async function save(values: ProfileFormValues) {
        const request: ProfileRequest = {
            name: values.name,
            bio: values.bio,
            interests: parseInterests(values.interests),
        };

        try {
            await onSave(request);

            reset({
                name: request.name,
                bio: request.bio,
                interests: request.interests.join(", "),
            });
        } catch {
            // The page displays the error. Preserve the form for retrying.
        }
    }

    return (
        <form noValidate onSubmit={form.handleSubmit(save)}>
            <p className="profile-form__intro">
                {profile
                    ? "Update your name, bio, and interests, then save your changes."
                    : "Save your profile first, then add at least one photo to complete it."}
            </p>

            <TextField
                label="Name"
                autoComplete="name"
                required
                disabled={busy}
                hint="Required. Up to 100 characters."
                error={errors.name?.message}
                {...form.register("name")}
            />

            <div className="field">
                <label htmlFor={bioId}>Bio (optional)</label>

                <textarea
                    id={bioId}
                    rows={5}
                    disabled={busy}
                    placeholder="Tell other students a little about yourself."
                    aria-invalid={errors.bio ? true : undefined}
                    aria-describedby={`${bioId}-${errors.bio ? "error" : "hint"}`}
                    {...form.register("bio")}
                />

                {errors.bio ? (
                    <small id={`${bioId}-error`} className="field__error">
                        {errors.bio.message}
                    </small>
                ) : (
                    <small id={`${bioId}-hint`} className="field__hint">
                        Up to 500 characters.
                    </small>
                )}
            </div>

            <TextField
                label="Interests (optional)"
                placeholder="Hiking, Chess, Music"
                disabled={busy}
                hint="Separate interests with commas. Up to 10 interests, 50 characters each. Repeated interests count once."
                error={errors.interests?.message}
                {...form.register("interests")}
            />

            <div className="profile-form__actions">
                <Button type="submit" loading={busy}>
                    Save profile
                </Button>
            </div>
        </form>
    );
}
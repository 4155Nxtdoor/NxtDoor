import { useState } from "react";
import { useProfile } from "../api/profile";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { PhotoUpload } from "../components/PhotoUpload";
import { ProfileCard } from "../components/ProfileCard";
import { ProfileForm } from "../components/ProfileForm";
import type { ProfileRequest } from "../types/profile";

function ProfilePage() {
    const { query, save, upload, remove } = useProfile();
    const [notice, setNotice] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const busy = save.isPending || upload.isPending || remove.isPending;

    async function runAction<T>(
        action: () => Promise<T>,
        message: string,
    ) {
        setNotice(null);
        setActionError(null);

        try {
            const result = await action();
            setNotice(message);
            return result;
        } catch (error) {
            setActionError(
                error instanceof Error ? error.message : "Please try again.",
            );
            throw error;
        }
    }

    if (query.isPending) {
        return (
            <Card>
                <h1>Your profile</h1>
                <p role="status">Loading your profile…</p>
            </Card>
        );
    }

    if (query.isError) {
        return (
            <Card>
                <h1>Your profile</h1>

                <Alert tone="error">{query.error.message}</Alert>

                <Button
                    onClick={() => void query.refetch()}
                    loading={query.isFetching}
                >
                    Try again
                </Button>
            </Card>
        );
    }

    const profile = query.data ?? null;
    const complete = Boolean(
        profile?.name.trim() && profile.photoUrls.length,
    );

    return (
        <div className="profile-page">
            <div className="profile-page__heading">
                <div>
                    <h1>
                        {profile ? "Your profile" : "Create your profile"}
                    </h1>
                    <p>Let other UNCC students get to know you.</p>
                </div>

                <span
                    className={`profile-status${complete ? " profile-status--ready" : ""
                        }`}
                >
                    {complete ? "Profile ready" : "Setup in progress"}
                </span>
            </div>

            {notice && <Alert tone="success">{notice}</Alert>}
            {actionError && <Alert tone="error">{actionError}</Alert>}

            {!complete && (
                <Alert tone="info">
                    {profile
                        ? "Your details are saved. Add at least one photo to complete your profile."
                        : "First save your details, then add at least one photo to complete your profile."}
                </Alert>
            )}

            <div className="profile-page__grid">
                <div className="profile-page__editor">
                    <Card>
                        <h2>About you</h2>

                        <ProfileForm
                            profile={profile}
                            saving={busy}
                            onSave={async (values: ProfileRequest) => {
                                await runAction(
                                    () => save.mutateAsync(values),
                                    "Profile details saved.",
                                );
                            }}
                        />
                    </Card>

                    <Card>
                        <h2>Your photos</h2>

                        {profile ? (
                            <PhotoUpload
                                profile={profile}
                                disabled={busy}
                                onUpload={async (file) => {
                                    await runAction(
                                        () => upload.mutateAsync(file),
                                        "Photo uploaded.",
                                    );
                                }}
                                onDelete={async (url) => {
                                    await runAction(
                                        () => remove.mutateAsync(url),
                                        "Photo removed.",
                                    );
                                }}
                            />
                        ) : (
                            <p className="profile-page__muted">
                                Save your details above to unlock photo uploads.
                            </p>
                        )}
                    </Card>
                </div>

                <aside
                    className="profile-page__preview"
                    aria-label="Saved profile preview"
                >
                    <h2>Saved profile preview</h2>

                    <p className="profile-page__muted">
                        Your saved changes appear here.
                    </p>

                    {profile ? (
                        <ProfileCard profile={profile} />
                    ) : (
                        <Card>
                            <p>
                                Your profile preview will appear after your first save.
                            </p>
                        </Card>
                    )}
                </aside>
            </div>
        </div>
    );
}
export default ProfilePage;
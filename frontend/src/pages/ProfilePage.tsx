import { useCallback, useState } from "react";
import { useProfile } from "../api/profile";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import CategoryForms from "../components/CategoryForms";
import { PhotoUpload } from "../components/PhotoUpload";
import { ProfileCard } from "../components/ProfileCard";
import { ProfileForm } from "../components/ProfileForm";
import type { ProfileRequest } from "../types/profile";
import type { CategoryPreferences } from "../types/categories";

function ProfilePage() {
  const { query, save, upload, remove } = useProfile();

  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Category preferences
  const [categoryPreferences, setCategoryPreferences] =
    useState<CategoryPreferences>({
      selectedCategories: [],
      study: null,
      gym: null,
      explore: null,
    });

  const handleCategoryChange = useCallback(
    (preferences: CategoryPreferences) => {
      setCategoryPreferences(preferences);
    },
    [],
  );

  const busy = save.isPending || upload.isPending || remove.isPending;

  async function runAction<T>(action: () => Promise<T>, message: string) {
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
        <h1>Getting your profile ready...</h1>
        <p role="status">Loading your information 💚</p>
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <h1>Your profile</h1>
        <Alert tone="error">{query.error.message}</Alert>
        <Button onClick={() => void query.refetch()} loading={query.isFetching}>
          Try again
        </Button>
      </Card>
    );
  }

  const profile = query.data ?? null;
  const hasName = Boolean(profile?.name.trim());
  const hasPhoto = Boolean(profile?.photoUrls.length);
  const complete = hasName && hasPhoto;

  const progress = ((Number(hasName) + Number(hasPhoto)) / 2) * 100;

  return (
    <div className="profile-page">
      {/* Welcome Header */}
      <section className="profile-hero">
        <div>
          <p className="dashboard-eyebrow">LET'S GET TO KNOW YOU 💚</p>
          <h1>Build your NxtDoor profile</h1>
          <p>
            Your future friends want to know the person behind the profile. Show
            them what makes you YOU!
          </p>
        </div>
        <div className="profile-hero__mascot">🌱</div>
      </section>

      {/* Progress */}
      <Card className="profile-progress">
        <div className="profile-progress__heading">
          <div>
            <h3>Your profile progress</h3>
            <p>A great profile helps people connect with you.</p>
          </div>
          <strong>{Math.round(progress)}%</strong>
        </div>

        <div
          className="profile-progress__track"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completion"
        >
          <div
            className="profile-progress__fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="profile-progress__steps">
          <span>{hasName ? "✓" : "○"} Profile details</span>
          <span>{hasPhoto ? "✓" : "○"} Profile photo</span>
        </div>
      </Card>

      {notice && <Alert tone="success">{notice}</Alert>}
      {actionError && <Alert tone="error">{actionError}</Alert>}

      {!complete && (
        <Alert tone="info">
          {profile
            ? "You're almost there! Add a profile photo to complete your profile."
            : "Start by adding your details, then upload a photo to complete your profile."}
        </Alert>
      )}

      {/* Main Profile Layout */}
      <div className="profile-page__grid">
        <div className="profile-page__editor">
          {/* About You */}
          <Card className="profile-editor-card">
            <div className="profile-section-title">
              <span>👋</span>
              <div>
                <h2>About You</h2>
                <p>Start with the basics. Let people know who you are.</p>
              </div>
            </div>

            <ProfileForm
              profile={profile}
              saving={busy}
              onSave={async (values: ProfileRequest) => {
                await runAction(
                  () => save.mutateAsync(values),
                  "Your profile details have been saved! 💚",
                );
              }}
            />
          </Card>

          {/* Category Interests */}
          <Card className="profile-editor-card">
            <div className="profile-section-title">
              <span>💚</span>
              <div>
                <h2>My Categories</h2>
                <p>
                  Choose the kinds of friendships and activities you're looking
                  for.
                </p>
              </div>
            </div>

            <CategoryForms
              onChange={handleCategoryChange}
              onSave={(preferences) => {
                handleCategoryChange(preferences);
                localStorage.setItem(
                  "nxtdoor-category-preferences",
                  JSON.stringify(preferences),
                );
              }}
            />
          </Card>

          {/* Vibe Card */}
          <Card className="profile-editor-card">
            <div className="profile-section-title">
              <span>✨</span>
              <div>
                <h2>Your Vibe Card</h2>
                <p>Give potential friends a little glimpse into your world.</p>
              </div>
            </div>

            <div className="vibe-card">
              <div className="vibe-card__header">
                <span>YOUR VIBE</span>
                <span>💚</span>
              </div>

              <h3>
                {profile?.name
                  ? `Hey, I'm ${profile.name.split(" ")[0]}!`
                  : "A little about me..."}
              </h3>

              <p>
                {profile?.bio ||
                  "Your bio will tell people a little more about your personality."}
              </p>

              <div className="vibe-card__divider" />

              <h4>Things I love</h4>

              <div className="vibe-card__interests">
                {profile?.interests.length ? (
                  profile.interests.map((interest) => (
                    <span key={interest}>{interest}</span>
                  ))
                ) : (
                  <span>Add your interests above!</span>
                )}
              </div>

              <p className="vibe-card__footer">
                The best friendships start with something in common. 🌱
              </p>
            </div>
          </Card>

          {/* Photos */}
          <Card className="profile-editor-card">
            <div className="profile-section-title">
              <span>📸</span>
              <div>
                <h2>Your Photos</h2>
                <p>Show people a little more of your everyday life.</p>
              </div>
            </div>

            {profile ? (
              <PhotoUpload
                profile={profile}
                disabled={busy}
                onUpload={async (file) => {
                  await runAction(
                    () => upload.mutateAsync(file),
                    "Photo uploaded successfully! 📸",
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

        {/* Preview */}
        <aside
          className="profile-page__preview"
          aria-label="Saved profile preview"
        >
          <div className="profile-preview-heading">
            <p className="dashboard-eyebrow">THE WAY OTHERS SEE YOU</p>
            <h2>Profile Preview</h2>
            <p>Your saved profile information appears here.</p>
          </div>

          {profile ? (
            <ProfileCard
              profile={profile}
              categoryPreferences={categoryPreferences}
            />
          ) : (
            <Card className="profile-preview-empty">
              <span>👀</span>
              <h3>Your profile is waiting!</h3>
              <p>Save your details to see your profile preview.</p>
            </Card>
          )}

          <div className="profile-preview-tip">
            <span>💡</span>
            <p>
              <strong>Profile tip:</strong> Adding interests and photos makes it
              easier for people to find something in common with you.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ProfilePage;

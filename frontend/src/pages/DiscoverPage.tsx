import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { useDiscovery } from "../api/discovery";
import { ApiError } from "../api/client";
import { useProfile } from "../api/profile";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { MatchScreen } from "../components/MatchScreen";
import { ProfileCard } from "../components/ProfileCard";
import type { Match } from "../types/matches";

function DiscoverPage() {
  const { query, swipe } = useDiscovery();
  const { query: myProfile } = useProfile();
  // The match to celebrate, set when a like completes a mutual match.
  const [newMatch, setNewMatch] = useState<Match | null>(null);
  const closeMatch = useCallback(() => setNewMatch(null), []);

  const profile = query.data;
  // The backend answers 403 when the user's own profile is missing or has no photo.
  const needsProfile =
    query.error instanceof ApiError && query.error.status === 403;

  function handleSwipe(liked: boolean) {
    if (!profile) return;

    swipe.mutate(
      {
        targetUserId: profile.userId,
        liked,
      },
      {
        onSuccess: (result) => {
          if (result.matched && result.match) setNewMatch(result.match);
        },
      },
    );
  }

  return (
    <div className="discover-page">
      <section className="page-header">
        <p className="dashboard-eyebrow">FIND YOUR PEOPLE 💚</p>
        <h1>Discover</h1>
        <p>
          Meet students who share your interests, goals, and campus experiences.
        </p>
      </section>

      <section className="discover-content">
        {query.isLoading && (
          <Card className="dashboard-empty">
            <div className="dashboard-empty__icon">🌱</div>
            <h2>Finding your people...</h2>
            <p>We're looking for students you might connect with.</p>
          </Card>
        )}

        {needsProfile && (
          <Card className="dashboard-empty">
            <div className="dashboard-empty__icon">✨</div>
            <h2>Finish your profile first</h2>
            <p>{query.error?.message}</p>
            <Link to="/profile" className="button button--primary">
              Set Up Profile
            </Link>
          </Card>
        )}

        {query.isError && !needsProfile && (
          <Card className="dashboard-empty">
            <h2>We couldn't load profiles</h2>
            <p>{query.error.message}</p>
            <Button variant="primary" onClick={() => void query.refetch()}>
              Try Again
            </Button>
          </Card>
        )}

        {query.isSuccess && !profile && (
          <Card className="dashboard-empty">
            <div className="dashboard-empty__icon">🌱</div>
            <h2>You're all caught up!</h2>
            <p>
              There aren't any more students to discover right now. Check back
              later for new connections.
            </p>
          </Card>
        )}

        {profile && (
          <div className="discover-card">
            <ProfileCard profile={profile} />

            {swipe.isError && <Alert tone="error">{swipe.error.message}</Alert>}

            <div className="discover-card__actions">
              <Button
                variant="secondary"
                onClick={() => handleSwipe(false)}
                disabled={swipe.isPending}
              >
                Pass
              </Button>

              <Button
                variant="primary"
                onClick={() => handleSwipe(true)}
                disabled={swipe.isPending}
              >
                Like 💚
              </Button>
            </div>

            {swipe.isPending && (
              <p className="profile-muted" role="status">
                Saving your choice...
              </p>
            )}
          </div>
        )}
      </section>

      {newMatch && (
        <MatchScreen
          currentUser={myProfile.data ?? null}
          match={newMatch}
          onClose={closeMatch}
        />
      )}
    </div>
  );
}

export default DiscoverPage;

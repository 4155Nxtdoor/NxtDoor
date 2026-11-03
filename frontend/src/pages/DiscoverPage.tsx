
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { useDiscovery } from "../api/discovery";

function DiscoverPage() {
  const { query, swipe } = useDiscovery();

  const profile = query.data;

  function handleSwipe(liked: boolean) {
    if (!profile) return;

    swipe.mutate({
      targetUserId: profile.userId,
      liked,
    });
  }

  return (
    <div className="discover-page">
      <section className="discover-header">
        <p className="dashboard-eyebrow">FIND YOUR PEOPLE 💚</p>
        <h1>Discover</h1>
        <p>
          Meet students who share your interests, goals, and campus experiences.
        </p>
      </section>

      <section className="discover-content">
        {query.isLoading && (
          <Card className="discover-empty">
            <div className="discover-empty__icon">🌱</div>
            <h2>Finding your people...</h2>
            <p>We're looking for students you might connect with.</p>
          </Card>
        )}

        {query.isError && (
          <Card className="discover-empty">
            <h2>We couldn't load profiles</h2>
            <p>
              {query.error instanceof Error
                ? query.error.message
                : "Something went wrong. Please try again."}
            </p>
            <Button variant="primary" onClick={() => query.refetch()}>
              Try Again
            </Button>
          </Card>
        )}

        {!query.isLoading && !query.isError && !profile && (
          <Card className="discover-empty">
            <div className="discover-empty__icon">🌱</div>
            <h2>You're all caught up!</h2>
            <p>
              There aren't any more students to discover right now.
              Check back later for new connections.
            </p>
          </Card>
        )}

        {profile && (
          <Card className="discover-profile">
            {profile.photoUrls.length > 0 ? (
              <img
                className="discover-profile__photo"
                src={profile.photoUrls[0]}
                alt={`${profile.name}'s profile`}
              />
            ) : (
              <div className="discover-profile__photo-placeholder">
                🌿
              </div>
            )}

            <div className="discover-profile__details">
              <h2>{profile.name}</h2>

              {profile.bio && <p>{profile.bio}</p>}

              {profile.interests.length > 0 && (
                <div className="discover-profile__interests">
                  {profile.interests.map((interest) => (
                    <span key={interest} className="interest-tag">
                      {interest}
                    </span>
                  ))}
                </div>
              )}

              <div className="discover-profile__actions">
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

              {swipe.isPending && <p>Saving your choice...</p>}

              {swipe.isError && (
                <p role="alert">
                  {swipe.error instanceof Error
                    ? swipe.error.message
                    : "Couldn't save your choice. Please try again."}
                </p>
              )}
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}

export default DiscoverPage;

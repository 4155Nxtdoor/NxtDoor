import { Link } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { useAuth } from "../hooks/useAuth";
import { useMatches } from "../api/matches";
import { useProfile } from "../api/profile";

function HomePage() {
  const { email } = useAuth();
  const { query } = useProfile();
  const matches = useMatches();
  const matchCount = matches.data?.length ?? 0;
  // While both requests are in flight, show one loading card instead of two.
  const loadingDashboard = query.isPending && matches.isPending;

  const profile = query.data ?? null;

  const firstName =
    profile?.name?.split(" ")[0] || email?.split("@")[0] || "there";

  const profileComplete = Boolean(
    profile?.name.trim() && profile.photoUrls.length > 0,
  );

  return (
    <div className="dashboard">
      {/* Welcome Section */}
      <section className="dashboard-welcome">
        <div>
          <p className="dashboard-eyebrow">YOUR CAMPUS COMMUNITY 💚</p>

          <h1>Hey, {firstName}! 👋</h1>

          <p>
            Your next friendship could be just around the corner. Let's find
            your people.
          </p>
        </div>

        <div className="dashboard-welcome__mascot">🌱</div>
      </section>

      {/* Profile Reminder */}
      {loadingDashboard && (
        <Card className="dashboard-empty">
          <p role="status">Loading your dashboard…</p>
        </Card>
      )}

      {query.isPending && !loadingDashboard && (
        <Card className="dashboard-empty">
          <p role="status">Loading your profile…</p>
        </Card>
      )}

      {query.isError && (
        <Card className="dashboard-empty">
          <h3>We couldn't load your profile</h3>
          <Alert tone="error">{query.error.message}</Alert>
          <Button
            variant="secondary"
            loading={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Retry profile
          </Button>
        </Card>
      )}

      {query.isSuccess && (
        <Card className="dashboard-profile">
          <div className="dashboard-profile__icon">
            {profileComplete ? "🎉" : "✨"}
          </div>

          <div className="dashboard-profile__content">
            <h3>
              {profileComplete
                ? "Your profile is ready!"
                : "Let's get your profile ready"}
            </h3>

            <p>
              {profileComplete
                ? "Your profile is ready for other students to discover."
                : "Add your details and a photo so other students can get to know you."}
            </p>
          </div>

          <Link
            to="/profile"
            className="button button--primary dashboard-profile__button"
          >
            {profileComplete ? "Edit Profile" : "Set Up Profile"}
          </Link>
        </Card>
      )}

      {/* Discover Section */}
      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <p className="dashboard-eyebrow">MEET SOMEONE NEW</p>
            <h2>Find your kind of people</h2>
            <p>What kind of friend are you looking for?</p>
          </div>
        </div>

        <div className="dashboard-categories">
          <article className="category-card category-card--study">
            <span className="category-card__icon">📚</span>
            <h3>Study Buddies</h3>
            <p>Find someone to study, work, and survive finals with.</p>
            <span className="category-card__tag">COMING SOON</span>
          </article>

          <article className="category-card category-card--gym">
            <span className="category-card__icon">🏋️</span>
            <h3>Gym Buddies</h3>
            <p>Find your workout partner and stay motivated together.</p>
            <span className="category-card__tag">COMING SOON</span>
          </article>

          <article className="category-card category-card--explore">
            <span className="category-card__icon">🌎</span>
            <h3>Explore Campus</h3>
            <p>Meet someone who wants to discover new places with you.</p>
            <span className="category-card__tag">COMING SOON</span>
          </article>
        </div>
      </section>

      {/* Connections Section */}
      <section className="dashboard-section">
        <div className="dashboard-section__heading">
          <div>
            <p className="dashboard-eyebrow">YOUR COMMUNITY</p>
            <h2>Your connections</h2>
            <p>Your friendships start here.</p>
          </div>
        </div>

        {matches.isPending && !loadingDashboard && (
          <Card className="dashboard-empty">
            <p role="status">Loading your connections…</p>
          </Card>
        )}

        {matches.isError && (
          <Card className="dashboard-empty">
            <h3>We couldn't load your connections</h3>
            <Alert tone="error">{matches.error.message}</Alert>
            <Button
              variant="secondary"
              loading={matches.isFetching}
              onClick={() => void matches.refetch()}
            >
              Retry connections
            </Button>
          </Card>
        )}

        {matches.isSuccess &&
          (matchCount > 0 ? (
            <Card className="dashboard-empty">
              <div className="dashboard-empty__icon">🎉</div>
              <h3>
                You have {matchCount} {matchCount === 1 ? "match" : "matches"}!
              </h3>
              <p>Keep discovering to meet even more people.</p>
              <Link to="/matches" className="button button--primary">
                See Matches
              </Link>
            </Card>
          ) : (
            <Card className="dashboard-empty">
              <div className="dashboard-empty__icon">💌</div>
              <h3>Your story starts here!</h3>
              <p>
                Once you start meeting people and making connections, you'll
                find them here.
              </p>
            </Card>
          ))}
      </section>
    </div>
  );
}

export default HomePage;

import { Link } from "react-router-dom";
import { useMatches } from "../api/matches";
import { Button } from "../components/Button";
import { Card } from "../components/Card";

function formatMatchedAt(matchedAt: string) {
  return new Date(matchedAt).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

function MatchesPage() {
  const matches = useMatches();

  return (
    <div className="matches-page">
      <section className="page-header">
        <p className="dashboard-eyebrow">YOUR CAMPUS CONNECTIONS 💚</p>

        <h1>Your Matches</h1>

        <p>Every great friendship starts with a connection.</p>
      </section>

      <section className="matches-content">
        {matches.isPending && (
          <Card className="dashboard-empty">
            <p role="status">Loading your matches...</p>
          </Card>
        )}

        {matches.isError && (
          <Card className="dashboard-empty">
            <h2>We couldn't load your matches</h2>
            <p>{matches.error.message}</p>
            <Button variant="primary" onClick={() => void matches.refetch()}>
              Try Again
            </Button>
          </Card>
        )}

        {matches.isSuccess && matches.data.length === 0 && (
          <Card className="dashboard-empty">
            <div className="dashboard-empty__icon">💌</div>

            <h2>Your matches will show up here!</h2>

            <p>
              When you and another student like each other's profiles, you'll
              find your new connection here.
            </p>

            <Link to="/discover" className="button button--primary">
              Start Discovering
            </Link>
          </Card>
        )}

        {matches.isSuccess && matches.data.length > 0 && (
          <ul className="match-list" aria-label="Your matches">
            {matches.data.map(({ matchId, matchedAt, profile }) => (
              <li key={matchId}>
                <Link to={`/matches/${matchId}`} className="match-list__item">
                  {profile.photoUrls[0] ? (
                    <img
                      className="match-list__photo"
                      src={profile.photoUrls[0]}
                      alt=""
                    />
                  ) : (
                    <span className="match-list__photo match-list__photo--empty">
                      🌱
                    </span>
                  )}
                  <span className="match-list__details">
                    <span className="match-list__name">{profile.name}</span>
                    <span className="match-list__meta">
                      Matched {formatMatchedAt(matchedAt)}
                      {profile.interests.length > 0 &&
                        ` · ${profile.interests.slice(0, 3).join(", ")}`}
                    </span>
                  </span>
                  <span className="match-list__action">Chat 💬</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default MatchesPage;

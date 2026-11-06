import { useMatches } from "../api/matches";
import { Button } from "../components/Button";
import { Card } from "../components/Card";

function MatchesPage() {
  const matches = useMatches();
  const count = matches.data?.length ?? 0;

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

        {matches.isSuccess && count === 0 && (
          <Card className="dashboard-empty">
            <div className="dashboard-empty__icon">💌</div>

            <h2>Your matches will show up here!</h2>

            <p>
              When you and another student like each other's profiles, you'll
              find your new connection here.
            </p>
          </Card>
        )}

        {/* Placeholder until the matches list is built: report the real count. */}
        {matches.isSuccess && count > 0 && (
          <Card className="dashboard-empty">
            <div className="dashboard-empty__icon">🎉</div>

            <h2>
              You have {count} {count === 1 ? "match" : "matches"}!
            </h2>

            <p>The full matches list is coming soon.</p>
          </Card>
        )}
      </section>
    </div>
  );
}

export default MatchesPage;

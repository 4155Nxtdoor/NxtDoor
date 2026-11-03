import { Card } from "../components/Card";

function MatchesPage() {
  return (
    <div className="matches-page">
      <section className="matches-header">
        <p className="dashboard-eyebrow">
          YOUR CAMPUS CONNECTIONS 💚
        </p>

        <h1>Your Matches</h1>

        <p>
          Every great friendship starts with a connection.
        </p>
      </section>

      <section className="matches-content">
        <Card className="matches-empty">
          <div className="matches-empty__icon">💌</div>

          <h2>Your matches will show up here!</h2>

          <p>
            When you and another student like each other's
            profiles, you'll find your new connection here.
          </p>
        </Card>
      </section>
    </div>
  );
}

export default MatchesPage;
import { Card } from "../components/Card";
import { useAuth } from "../hooks/useAuth";

/** Signed-in landing page. Week 2 replaces this with profile setup. */
function HomePage() {
  const { email } = useAuth();

  return (
    <Card>
      <h1>You&apos;re in!</h1>
      <p>
        Signed in as <strong>{email}</strong>. Profile setup is coming next.
      </p>
    </Card>
  );
}

export default HomePage;

import { Link } from "react-router-dom";
import { Card } from "../components/Card";
import { useAuth } from "../hooks/useAuth";

function HomePage() {
  const { email } = useAuth();

  return (
    <Card>
      <h1>You&apos;re in!</h1>

      <p>
        Signed in as <strong>{email}</strong>. Set up your profile
        to help other students get to know you.
      </p>

      <Link
        to="/profile"
        className="button button--primary home-profile-link"
      >
        Create or edit your profile
      </Link>
    </Card>
  );
}

export default HomePage;
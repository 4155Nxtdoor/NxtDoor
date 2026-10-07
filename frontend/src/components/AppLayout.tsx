import { Link, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Button } from "./Button";

/** Shell for signed-in screens: header with the brand and a log-out button. */
export function AppLayout() {
  const { email, signOut } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="app-header__brand">
          NxtDoor
        </Link>
        <div className="app-header__account">
          <span className="app-header__email">{email}</span>
          <Button variant="secondary" onClick={signOut}>
            Log out
          </Button>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}

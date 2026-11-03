
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Button } from "./Button";

export function AppLayout() {
  const { email, signOut } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <NavLink to="/" className="app-header__brand">
          <span className="app-header__logo">N</span>
          <span>xtDoor</span>
        </NavLink>

        <nav className="app-nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `app-nav__link ${isActive ? "app-nav__link--active" : ""}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/discover"
            className={({ isActive }) =>
              `app-nav__link ${isActive ? "app-nav__link--active" : ""}`
            }
          >
            Discover
          </NavLink>

          <NavLink
            to="/matches"
            className={({ isActive }) =>
              `app-nav__link ${isActive ? "app-nav__link--active" : ""}`
            }
          >
            Matches
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `app-nav__link ${isActive ? "app-nav__link--active" : ""}`
            }
          >
            My Profile
          </NavLink>
        </nav>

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

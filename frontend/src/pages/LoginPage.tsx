import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../api/auth";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      const response = await login({
        email,
        password,
      });

      console.log("Login successful:", response);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand">
          <h1>NxtDoor</h1>
          <p>Find your people at UNC Charlotte.</p>
        </div>

        <div className="login-content">
          <h2>Welcome Back!</h2>
          <p className="login-subtitle">
            Log in to connect with people on campus.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">UNCC Email</label>

              <input
                id="email"
                type="email"
                placeholder="you@charlotte.edu"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>

            <button className="login-button" type="submit">
              Log In
            </button>
          </form>

          <div className="signup-prompt">
            <span>Don't have an account?</span>

            <button
              className="signup-button"
              type="button"
              onClick={() => navigate("/signup")}
            >
              Sign Up
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

export default LoginPage;
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { register } from "../api/auth";

function SignUpPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setMessage("");
    setError("");

    try {
      const response = await register({
        email,
        password,
      });

      setMessage(response.message);
    } catch (error) {
      setError("Registration failed. Please check your information.");
      console.error("Registration failed:", error);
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
          <h2>Create Your Account</h2>

          <p className="login-subtitle">
            Sign up to start connecting with people on campus.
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
                placeholder="Create a password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                maxLength={100}
                required
              />

              <small>Password must be at least 8 characters.</small>
            </div>

            {message && <p>{message}</p>}

            {error && <p>{error}</p>}

            <button className="login-button" type="submit">
              Sign Up
            </button>
          </form>

          <div className="signup-prompt">
            <span>Already have an account?</span>

            <button
              className="signup-button"
              type="button"
              onClick={() => navigate("/login")}
            >
              Log In
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

export default SignUpPage;
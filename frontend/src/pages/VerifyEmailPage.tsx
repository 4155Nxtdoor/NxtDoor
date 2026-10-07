import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../api/auth";
import { Alert } from "../components/Alert";
import { AuthLayout } from "../components/AuthLayout";
import { ResendVerification } from "../components/ResendVerification";

/** Landing page for the link in the verification email: /verify?token=... */
function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { mutate, isSuccess, isError, error } = useMutation({
    mutationFn: verifyEmail,
  });

  // Tokens are single-use, so guard against StrictMode running this effect twice.
  const requested = useRef(false);
  useEffect(() => {
    if (token && !requested.current) {
      requested.current = true;
      mutate(token);
    }
  }, [token, mutate]);

  if (isSuccess) {
    return (
      <AuthLayout title="Email verified">
        <Alert tone="success">Your account is ready.</Alert>
        <p className="auth-card__switch">
          <Link to="/login">Log in to NxtDoor</Link>
        </p>
      </AuthLayout>
    );
  }

  if (!token || isError) {
    return (
      <AuthLayout title="We couldn't verify your email">
        <Alert tone="error">
          {error?.message ?? "This verification link is incomplete."}
        </Alert>
        <p className="auth-card__muted">Enter your email to get a new link.</p>
        <ResendVerification />
        <p className="auth-card__switch">
          <Link to="/login">Back to log in</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Verifying your email…">
      <p className="auth-card__muted">This only takes a moment.</p>
    </AuthLayout>
  );
}

export default VerifyEmailPage;

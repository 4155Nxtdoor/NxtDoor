import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { login } from "../api/auth";
import { ApiError } from "../api/client";
import { Alert } from "../components/Alert";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/Button";
import { ResendVerification } from "../components/ResendVerification";
import { TextField } from "../components/TextField";
import { useAuth } from "../hooks/useAuth";
import { loginSchema, type LoginForm } from "../types/auth";

function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: { pathname: string } } | null)?.from
      ?.pathname ?? "/";

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (auth) => {
      signIn(auth);
      navigate(redirectTo, { replace: true });
    },
  });
  // The backend answers 403 only for a correct password on an unverified account.
  const needsVerification =
    loginMutation.error instanceof ApiError &&
    loginMutation.error.status === 403;

  return (
    <AuthLayout
      title="Welcome back!"
      subtitle="Log in to connect with people on campus."
    >
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => loginMutation.mutate(values))}
      >
        <TextField
          label="UNCC Email"
          type="email"
          autoComplete="email"
          placeholder="you@charlotte.edu"
          error={errors.email?.message}
          {...form.register("email")}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...form.register("password")}
        />

        {loginMutation.isError && (
          <Alert tone="error">{loginMutation.error.message}</Alert>
        )}

        <Button
          type="submit"
          className="button--block"
          loading={loginMutation.isPending}
        >
          Log In
        </Button>
      </form>

      {needsVerification && (
        <ResendVerification email={loginMutation.variables?.email} />
      )}

      <p className="auth-card__switch">
        Don&apos;t have an account? <Link to="/signup">Sign up</Link>
      </p>
    </AuthLayout>
  );
}

export default LoginPage;

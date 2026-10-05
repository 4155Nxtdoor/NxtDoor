import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { register } from "../api/auth";
import { Alert } from "../components/Alert";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/Button";
import { ResendVerification } from "../components/ResendVerification";
import { TextField } from "../components/TextField";
import { signUpSchema, type SignUpForm } from "../types/auth";

function SignUpPage() {
  const form = useForm<SignUpForm>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });
  const { errors } = form.formState;

  const signUp = useMutation({ mutationFn: register });

  if (signUp.isSuccess) {
    const email = signUp.variables.email;
    return (
      <AuthLayout title="Check your email">
        <Alert tone="success">
          We sent a verification link to <strong>{email}</strong>. Open it to
          finish creating your account. The link expires in 24 hours.
        </Alert>
        <p className="auth-card__muted">Didn&apos;t get it?</p>
        <ResendVerification email={email} />
        <p className="auth-card__switch">
          Already verified? <Link to="/login">Log in</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Sign up to start connecting with people on campus."
    >
      <form
        noValidate
        onSubmit={form.handleSubmit((values) =>
          signUp.mutate({ email: values.email, password: values.password }),
        )}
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
          autoComplete="new-password"
          placeholder="Create a password"
          hint="At least 8 characters."
          error={errors.password?.message}
          {...form.register("password")}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...form.register("confirmPassword")}
        />

        {signUp.isError && <Alert tone="error">{signUp.error.message}</Alert>}

        <Button
          type="submit"
          className="button--block"
          loading={signUp.isPending}
        >
          Sign Up
        </Button>
      </form>

      <p className="auth-card__switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}

export default SignUpPage;

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { resendVerification } from "../api/auth";
import { loginSchema } from "../types/auth";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { TextField } from "./TextField";

const emailOnly = loginSchema.pick({ email: true });

/**
 * Requests a fresh verification link. Pass `email` when it's already known
 * (e.g. right after signup); otherwise the user is asked for it.
 */
export function ResendVerification({ email }: { email?: string }) {
  const resend = useMutation({ mutationFn: resendVerification });
  const form = useForm<z.infer<typeof emailOnly>>({
    resolver: zodResolver(emailOnly),
    defaultValues: { email: email ?? "" },
  });

  if (resend.isSuccess) {
    return <Alert tone="success">{resend.data.message}</Alert>;
  }

  return (
    <form
      className="resend"
      noValidate
      onSubmit={form.handleSubmit((values) => resend.mutate(values.email))}
    >
      {!email && (
        <TextField
          label="UNCC Email"
          type="email"
          autoComplete="email"
          placeholder="you@charlotte.edu"
          error={form.formState.errors.email?.message}
          {...form.register("email")}
        />
      )}
      {resend.isError && <Alert tone="error">{resend.error.message}</Alert>}
      <Button type="submit" variant="secondary" loading={resend.isPending}>
        Resend verification email
      </Button>
    </form>
  );
}

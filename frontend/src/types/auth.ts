import { z } from "zod";

export interface AuthResponse {
  token: string;
  email: string;
}

export interface MessageResponse {
  message: string;
}

export const SCHOOL_DOMAIN = "@charlotte.edu";

const schoolEmail = z
  .email("Enter a valid email address")
  .refine((email) => email.toLowerCase().endsWith(SCHOOL_DOMAIN), {
    message: `Use your ${SCHOOL_DOMAIN} email`,
  });

export const loginSchema = z.object({
  email: schoolEmail,
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z
  .object({
    email: schoolEmail,
    // Mirrors RegisterRequest's @Size(min = 8, max = 100) on the backend.
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password must be at most 100 characters"),
    confirmPassword: z.string(),
  })
  .refine((form) => form.password === form.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export type LoginForm = z.infer<typeof loginSchema>;
export type SignUpForm = z.infer<typeof signUpSchema>;
export type RegisterRequest = Omit<SignUpForm, "confirmPassword">;

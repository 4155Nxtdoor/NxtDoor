import type { ReactNode } from "react";
import { Card } from "./Card";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Centered brand card shared by the signup, login, and verify-email screens. */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="auth-page">
      <Card className="auth-card">
        <div className="brand">
          <h1>NxtDoor</h1>
          <p>Find your people at UNC Charlotte.</p>
        </div>
        <h2 className="auth-card__title">{title}</h2>
        {subtitle && <p className="auth-card__subtitle">{subtitle}</p>}
        {children}
      </Card>
    </main>
  );
}

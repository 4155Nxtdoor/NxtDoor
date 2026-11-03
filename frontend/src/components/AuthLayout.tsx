
import type { ReactNode } from "react";
import { Card } from "./Card";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="auth-page">
      <div className="auth-layout">

        {/* Welcome / Branding Section */}
        <section className="auth-welcome">
          <div className="auth-welcome__content">
            <div className="auth-logo">
              <span>N</span>
            </div>

            <p className="auth-eyebrow">YOUR CAMPUS. YOUR PEOPLE.</p>

            <h1>
              Making campus
              <br />
              feel a little
              <br />
              <span>smaller.</span>
            </h1>

            <p className="auth-welcome__description">
              Meet new friends, find your study buddies,
              and discover people who make college
              even better.
            </p>

            <div className="auth-welcome__art">
              <div className="art-circle art-circle--one">💚</div>
              <div className="art-circle art-circle--two">👋</div>
              <div className="art-circle art-circle--three">✨</div>
              <div className="art-circle art-circle--four">☀️</div>
              <div className="art-center">N</div>
            </div>

            <p className="auth-welcome__footer">
              Good people are closer than you think.
            </p>
          </div>
        </section>

        {/* Login / Signup Form */}
        <Card className="auth-card">
          <div className="brand">
            <h1>NxtDoor</h1>
            <p>Find your people at UNC Charlotte.</p>
          </div>

          <h2 className="auth-card__title">{title}</h2>

          {subtitle && (
            <p className="auth-card__subtitle">{subtitle}</p>
          )}

          {children}
        </Card>

      </div>
    </main>
  );
}

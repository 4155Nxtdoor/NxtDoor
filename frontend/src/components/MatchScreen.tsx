import { useEffect, useId, useRef } from "react";
import Confetti from "react-confetti";
import { Link } from "react-router-dom";
import type { Match } from "../types/matches";
import type { Profile } from "../types/profile";
import { Button } from "./Button";

interface MatchScreenProps {
  /** The signed-in user's own profile; null while it's still loading. */
  currentUser: Profile | null;
  /** The match returned by the swipe that completed it. */
  match: Match;
  onClose: () => void;
}

function prefersReducedMotion() {
  return (
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );
}

/** The "It's a Match!" moment shown when a like completes a mutual match. */
export function MatchScreen({ currentUser, match, onClose }: MatchScreenProps) {
  const headingId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const matchedUser = match.profile;

  // Move focus into the dialog and let Escape close it.
  useEffect(() => {
    closeButton.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="match-screen">
      {!prefersReducedMotion() && (
        <Confetti recycle={false} numberOfPieces={200} />
      )}

      <div
        className="match-screen__card card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
      >
        <h1 id={headingId}>🎉 It&apos;s a Match! 🎉</h1>
        <p>You and {matchedUser.name} liked each other!</p>

        <div className="match-screen__avatars">
          <Avatar profile={currentUser} fallbackName="You" />
          <span className="match-screen__plus" aria-hidden="true">
            +
          </span>
          <Avatar profile={matchedUser} fallbackName={matchedUser.name} />
        </div>

        <div className="match-screen__actions">
          <Button ref={closeButton} variant="secondary" onClick={onClose}>
            Keep Discovering
          </Button>
          <Link
            to={`/matches/${match.matchId}`}
            className="button button--primary"
          >
            Start Chatting
          </Link>
        </div>
      </div>
    </div>
  );
}

function Avatar({
  profile,
  fallbackName,
}: {
  profile: Profile | null;
  fallbackName: string;
}) {
  const name = profile?.name ?? fallbackName;
  const photo = profile?.photoUrls[0];

  return (
    <figure className="match-screen__avatar">
      {photo ? (
        <img src={photo} alt={`${name}'s profile photo`} />
      ) : (
        <div className="match-screen__avatar-empty" aria-hidden="true">
          🌱
        </div>
      )}
      <figcaption>{name}</figcaption>
    </figure>
  );
}

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef } from "react";
import type { KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { useMatches } from "../api/matches";
import { useConversation } from "../api/messages";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { messageSchema, type MessageForm } from "../types/messages";

function formatTime(sentAt: string) {
  return new Date(sentAt).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** A conversation with one match, at /matches/:matchId. Polls for new messages every 3s. */
function MessagePage() {
  const { matchId = "" } = useParams();
  const matches = useMatches();
  const { query, send } = useConversation(matchId);
  const match = matches.data?.find(
    (candidate) => candidate.matchId === matchId,
  );
  const name = match?.profile.name ?? "your match";

  const inputId = useId();
  const endOfMessages = useRef<HTMLLIElement>(null);
  const form = useForm<MessageForm>({
    resolver: zodResolver(messageSchema),
    defaultValues: { body: "" },
  });

  const messageCount = query.data?.length ?? 0;
  // Keep the newest message in view as messages arrive.
  useEffect(() => {
    endOfMessages.current?.scrollIntoView?.({ block: "end" });
  }, [messageCount]);

  // The backend answers 404 for an unknown match or one the user isn't part of. (The cached
  // matches list isn't used for this: it can briefly lag behind a brand-new match.)
  const unavailable =
    query.error instanceof ApiError && query.error.status === 404;

  if (unavailable) {
    return (
      <Card className="dashboard-empty">
        <div className="dashboard-empty__icon">💬</div>
        <h1>This conversation isn&apos;t available</h1>
        <p>It may have been removed, or the link is wrong.</p>
        <Link to="/matches" className="button button--primary">
          Back to Matches
        </Link>
      </Card>
    );
  }

  function submit({ body }: MessageForm) {
    send.mutate(body, { onSuccess: () => form.reset({ body: "" }) });
  }

  // Enter sends; Shift+Enter starts a new line.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void form.handleSubmit(submit)();
    }
  }

  const photo = match?.profile.photoUrls[0];

  return (
    <div className="chat-page">
      <header className="chat-header">
        <Link to="/matches" className="chat-header__back">
          ← Matches
        </Link>
        {photo && (
          <img
            className="chat-header__photo"
            src={photo}
            alt={`${name}'s profile photo`}
          />
        )}
        <h1>{match?.profile.name ?? "Chat"}</h1>
      </header>

      <Card className="chat-card">
        {query.isPending && (
          <p className="chat-status" role="status">
            Loading messages…
          </p>
        )}

        {query.isError && !query.data && (
          <div className="chat-status">
            <Alert tone="error">{query.error.message}</Alert>
            <Button variant="secondary" onClick={() => void query.refetch()}>
              Try Again
            </Button>
          </div>
        )}

        {query.data && (
          <ol className="chat-messages" aria-label={`Messages with ${name}`}>
            {query.data.length === 0 && (
              <li className="chat-status">Say hi to {name}! 👋</li>
            )}
            {query.data.map((message) => (
              <li
                key={message.id}
                className={`chat-message ${message.mine ? "chat-message--mine" : "chat-message--theirs"}`}
              >
                <span className="visually-hidden">
                  {message.mine ? "You" : name}:{" "}
                </span>
                <p className="chat-message__body">{message.body}</p>
                <time className="chat-message__time" dateTime={message.sentAt}>
                  {formatTime(message.sentAt)}
                </time>
              </li>
            ))}
            <li ref={endOfMessages} aria-hidden="true" />
          </ol>
        )}

        {query.isError && query.data && (
          <p className="chat-reconnecting" role="status">
            Couldn&apos;t check for new messages. Trying again…
          </p>
        )}

        {send.isError && (
          <Alert tone="error">
            Message failed to send: {send.error.message}
          </Alert>
        )}

        <form
          className="chat-form"
          noValidate
          onSubmit={form.handleSubmit(submit)}
        >
          <label htmlFor={inputId} className="visually-hidden">
            Message
          </label>
          <textarea
            id={inputId}
            rows={2}
            placeholder={`Message ${name}…`}
            disabled={!query.data}
            aria-invalid={form.formState.errors.body ? true : undefined}
            onKeyDown={onKeyDown}
            {...form.register("body")}
          />
          <Button type="submit" loading={send.isPending} disabled={!query.data}>
            Send
          </Button>
        </form>
        {form.formState.errors.body && (
          <small className="field__error">
            {form.formState.errors.body.message}
          </small>
        )}
      </Card>
    </div>
  );
}

export default MessagePage;

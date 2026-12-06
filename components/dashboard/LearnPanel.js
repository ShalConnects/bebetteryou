"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/libs/cn";
import { postToday } from "./today-api";

const yearText = (y) => (y < 0 ? `${-y} BC` : String(y));

/** Quiz and This-or-That: pick an option, see if it was right and why. */
function Questions({ questions }) {
  const [picked, setPicked] = useState({});
  return (
    <ol className="space-y-3">
      {questions.map((q, qi) => (
        <li key={qi} className="space-y-2">
          <p className="font-medium">{q.q}</p>
          <div className="flex flex-wrap gap-2">
            {q.options.map((o, oi) => {
              const shown = picked[qi] != null;
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={shown}
                  onClick={() => setPicked((p) => ({ ...p, [qi]: oi }))}
                  className={cn(
                    "rounded-md border border-border px-3 py-1.5 text-left",
                    shown && oi === q.answer && "border-primary bg-primary/15",
                    shown &&
                      oi === picked[qi] &&
                      oi !== q.answer &&
                      "border-destructive bg-destructive/10",
                  )}
                >
                  {o}
                </button>
              );
            })}
          </div>
          {picked[qi] != null && q.why ? (
            <p className="text-muted-foreground">{q.why}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** Chrono: tap the events from oldest to newest. */
function Chrono({ events }) {
  const [order, setOrder] = useState([]);
  const shuffled = useState(() =>
    events.map((e, i) => i).sort(() => Math.random() - 0.5),
  )[0];
  const done = order.length === events.length;
  const right = [...events.keys()].sort(
    (a, b) => events[a].year - events[b].year,
  );
  return (
    <div className="space-y-2">
      <p className="font-medium">Tap these from oldest to newest.</p>
      <div className="flex flex-wrap gap-2">
        {shuffled.map((i) => {
          const at = order.indexOf(i);
          return (
            <button
              key={i}
              type="button"
              disabled={at >= 0}
              onClick={() => setOrder((o) => [...o, i])}
              className={cn(
                "rounded-md border border-border px-3 py-1.5 text-left",
                at >= 0 &&
                  (done
                    ? right[at] === i
                      ? "border-primary bg-primary/15"
                      : "border-destructive bg-destructive/10"
                    : "opacity-60"),
              )}
            >
              {at >= 0 ? `${at + 1}. ` : ""}
              {events[i].text}
              {done ? ` (${yearText(events[i].year)})` : ""}
            </button>
          );
        })}
      </div>
      {done ? (
        <p className="text-muted-foreground">
          {order.every((i, k) => right[k] === i)
            ? "All in order."
            : "Correct order: " + right.map((i) => events[i].text).join(" → ")}
          <button
            type="button"
            className="ml-2 underline"
            onClick={() => setOrder([])}
          >
            Try again
          </button>
        </p>
      ) : null}
    </div>
  );
}

function Lesson({ lesson, onLearned, busy }) {
  const { game } = lesson;
  return (
    <article className="space-y-3 text-sm">
      <p className="text-xs text-muted-foreground">{lesson.topic}</p>
      <h3 className="text-lg font-semibold">{lesson.title}</h3>
      {lesson.paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <div className="rounded-lg border border-border p-3">
        {game.type === "chrono" ? (
          <Chrono events={game.events} />
        ) : (
          <Questions questions={game.questions} />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {onLearned ? (
          lesson.learned ? (
            <span className="text-primary">✓ Learned</span>
          ) : (
            <Button size="sm" disabled={busy} onClick={onLearned}>
              ✓ Got it
            </Button>
          )
        ) : null}
        <a
          href={lesson.source.url}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-muted-foreground underline"
        >
          Source: Wikipedia, {lesson.source.title}
        </a>
      </div>
    </article>
  );
}

/** One short lesson a day on Sal's topics, plus "Another one" (a few a day) and the last two weeks to look back on. */
export default function LearnPanel({ learn }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const act = (label, body) => {
    setBusy(label);
    setError("");
    postToday(body)
      .then(() => router.refresh())
      .catch((e) => setError(e.message))
      .finally(() => setBusy(""));
  };
  const { today, earlier, streak, perDay } = learn;
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        {streak
          ? `🔥 ${streak} day${streak === 1 ? "" : "s"} in a row`
          : "Mark a lesson learned to start a streak."}
      </p>
      {today.map((l, i) => (
        <Lesson
          key={i}
          lesson={l}
          busy={Boolean(busy)}
          onLearned={() => act(`l${i}`, { action: "learned", i })}
        />
      ))}
      {today.length < perDay ? (
        <Button
          variant="outline"
          size="sm"
          disabled={Boolean(busy)}
          onClick={() => act("new", { action: "lesson" })}
        >
          {busy === "new"
            ? "Writing a lesson… (about 15 seconds)"
            : today.length
              ? "Another one"
              : "Today's lesson"}
        </Button>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {earlier.length ? (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Earlier lessons</h3>
          {earlier.map((l, i) => (
            <details
              key={i}
              className="rounded-md border border-border p-2 text-sm"
            >
              <summary className="cursor-pointer">
                {l.learned ? "✓ " : ""}
                {l.title}{" "}
                <span className="text-muted-foreground">
                  · {l.topic} · {l.date}
                </span>
              </summary>
              <div className="mt-3">
                <Lesson lesson={l} />
              </div>
            </details>
          ))}
        </section>
      ) : null}
    </div>
  );
}

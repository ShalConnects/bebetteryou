import Link from "next/link";
import { Button } from "@/components/ui/button";
import GymCard from "@/components/dashboard/GymCard";
import LearnPanel from "@/components/dashboard/LearnPanel";
import PanelTabs from "@/components/dashboard/PanelTabs";
import RefreshNews from "@/components/dashboard/RefreshNews";
import { DashPage, DashPanel, Stat } from "@/components/dashboard/ui";
import { requireAdminPage } from "@/libs/dashboard-auth";
import { getStatus } from "@/libs/shal-outreach/run";
import { MAX_BAD_RATE } from "@/libs/shal-outreach/store";
import { listPosts } from "@/libs/shal-social/run";
import { NETWORKS, postWhen } from "@/libs/shal-social/networks";
import { readToday, weekCounts } from "@/libs/shal-today";
import { readLearn } from "@/libs/shal-learn";

export const metadata = { title: "ShalConnects Today" };
export const dynamic = "force-dynamic";

const longDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full",
  timeZone: "Asia/Dhaka",
});
const clock = new Intl.DateTimeFormat("en-GB", {
  timeStyle: "short",
  timeZone: "Asia/Dhaka",
});
const open = (href) => (
  <Button asChild variant="outline" size="sm">
    <Link href={href}>Open</Link>
  </Button>
);
/** One failing source shows its error in its own card, never blanks the page. */
const settle = async (p) =>
  p.then(
    (value) => ({ value }),
    (e) => ({ error: e.message || "Failed to load" }),
  );
const Failed = ({ error }) => (
  <p className="text-sm text-destructive">{error}</p>
);

export default async function ShalToday() {
  await requireAdminPage();
  const [outreach, posts, today, learn] = await Promise.all([
    settle(getStatus()),
    settle(listPosts()),
    settle(readToday()),
    settle(readLearn()),
  ]);
  const o = outreach.value;
  const t = today.value;
  const rate = o?.health?.rate || 0;

  return (
    <DashPage title="Today" description={longDate.format(new Date())}>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <DashPanel title="Outreach" action={open("/dashboard/outreach")}>
            {o ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <Stat label="Sent today" value={`${o.usedToday}/${o.cap}`} />
                <Stat label="Left to send" value={o.remaining} />
                <Stat
                  label="Bounce rate"
                  value={
                    <span
                      className={
                        rate > MAX_BAD_RATE * 0.8 ? "text-destructive" : ""
                      }
                    >
                      {(rate * 100).toFixed(1)}%
                    </span>
                  }
                  hint={
                    o.health?.paused
                      ? "Paused: over 30%"
                      : `pauses over ${MAX_BAD_RATE * 100}%`
                  }
                />
                <Stat
                  label="Replies"
                  value={o.replied}
                  hint={`of ${o.sentTotal.toLocaleString()} sent`}
                />
              </div>
            ) : (
              <Failed error={outreach.error} />
            )}
          </DashPanel>

          <DashPanel
            title="News & Learn"
            description={
              t ? `News updated ${clock.format(new Date(t.newsAt))}` : null
            }
            action={<RefreshNews />}
          >
            <PanelTabs
              tabs={[
                [
                  "News",
                  <div key="news" className="space-y-4">
                    {t ? (
                      t.news.map(({ label, items }) => (
                        <section key={label}>
                          <h3 className="mb-1 text-sm font-semibold">
                            {label}
                          </h3>
                          {items.length ? (
                            <ul className="space-y-1 text-sm">
                              {items.map((it) => (
                                <li key={it.link}>
                                  <a
                                    href={it.link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="hover:underline"
                                  >
                                    {it.title}
                                  </a>
                                  <span className="text-muted-foreground">
                                    {" "}
                                    ·{" "}
                                    {[
                                      it.source,
                                      it.date &&
                                        new Date(it.date).toLocaleDateString(
                                          "en-GB",
                                          { day: "numeric", month: "short" },
                                        ),
                                    ]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-muted-foreground">
                              No headlines right now.
                            </p>
                          )}
                        </section>
                      ))
                    ) : (
                      <Failed error={today.error} />
                    )}
                  </div>,
                ],
                [
                  "Learn",
                  learn.value ? (
                    <LearnPanel key="learn" learn={learn.value} />
                  ) : (
                    <Failed key="learn" error={learn.error} />
                  ),
                ],
              ]}
            />
          </DashPanel>
        </div>

        <div className="min-w-0 space-y-4">
          <DashPanel title="Gym" description="Goal: 3 days a week.">
            {t ? (
              <GymCard
                today={t.gyms.find((g) => g.date === t.date)}
                weeks={weekCounts(
                  t.gyms.map((g) => g.date),
                  t.date,
                )}
                recent={t.gyms.slice(0, 5)}
              />
            ) : (
              <Failed error={today.error} />
            )}
          </DashPanel>

          <DashPanel
            title="Posting"
            description="Latest personal posts."
            action={open("/dashboard/shal/post")}
          >
            {posts.value ? (
              <ul className="space-y-2 text-sm">
                {posts.value.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <p className="truncate">{p.text}</p>
                    <p
                      className={
                        p.status === "failed"
                          ? "text-destructive"
                          : "text-muted-foreground"
                      }
                    >
                      {postWhen(p)} ·{" "}
                      {p.networks.map((n) => NETWORKS[n]).join(", ")}
                    </p>
                  </li>
                ))}
                {posts.value.length ? null : (
                  <li className="text-muted-foreground">No posts yet.</li>
                )}
              </ul>
            ) : (
              <Failed error={posts.error} />
            )}
          </DashPanel>
        </div>
      </div>
    </DashPage>
  );
}

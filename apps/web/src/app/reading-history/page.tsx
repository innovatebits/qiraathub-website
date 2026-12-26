import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { noIndex } from "@/lib/site/seo";
import { AccountPageShell } from "@/components/account/AccountPageShell";
import { getAccountGate } from "@/lib/auth/account-gate";
import { featureFlags } from "@/lib/features/features";
import { getReadingDays } from "@/lib/personal/reading-data";
import { dateKey } from "@/lib/personal/reading-goal";
import {
  computeStreak,
  formatDuration,
  isStatsRange,
  monthSummaries,
  totalsForRange,
  weekProgress,
  type StatsRange,
} from "@/lib/personal/reading-stats";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: noIndex,
  title: "Reading History",
  description: "Your reading streak, totals and history.",
};

const RANGE_LABEL: Record<StatsRange, string> = { week: "Week", month: "Month", year: "Year", all: "All time" };
const WEEKDAY = ["S", "M", "T", "W", "T", "F", "S"];
const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleString("en", { month: "long" }));

export default async function ReadingHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; year?: string; month?: string }>;
}) {
  if (!featureFlags.readingHistory) notFound();
  const params = await searchParams;
  const gate = await getAccountGate();
  const days = gate.kind === "ok" ? await getReadingDays() : [];
  // The server's date. The reader sends the user's local day, so a user far from UTC may see a one-day offset here.
  const today = dateKey(new Date());
  const thisYear = Number(today.slice(0, 4));
  const range: StatsRange = isStatsRange(params.range) ? params.range : "week";
  const requestedYear = Number(params.year);
  const year = Number.isInteger(requestedYear) && requestedYear >= 2000 && requestedYear <= thisYear ? requestedYear : thisYear;
  const month = Number(params.month);
  const totals = totalsForRange(days, range, today);
  const streak = computeStreak(days, today);
  const week = weekProgress(days, today);
  const months = monthSummaries(days, year);
  const monthDays = month >= 1 && month <= 12 ? days.filter((d) => d.day.startsWith(`${year}-${String(month).padStart(2, "0")}-`)).sort((a, b) => (a.day < b.day ? 1 : -1)) : null;

  return (
    <AccountPageShell gate={gate} signedOutText="Sign in to see your reading streak and history." title="Reading History">
      <section aria-labelledby="streak-title" className="account-section">
        <div className="panel account-card">
          <h2 className="account-section__title" id="streak-title">{streak} day streak</h2>
          <p className="account-muted">This week&rsquo;s progress</p>
          <ol aria-label="This week" className="week-dots">
            {week.map((day) => (
              <li
                aria-label={`${day.key}${day.read ? ", read" : day.isFuture ? "" : ", not read"}`}
                className="week-dot"
                data-read={day.read}
                data-today={day.isToday}
                key={day.key}
              >
                {day.read ? "✓" : WEEKDAY[day.weekday]}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="stats-title" className="account-section">
        <div className="account-row">
          <h2 className="account-section__title" id="stats-title">My Stats</h2>
          <nav aria-label="Stats range" className="account-tabs" style={{ marginBottom: 0, flexShrink: 0 }}>
            {(Object.keys(RANGE_LABEL) as StatsRange[]).map((key) => (
              <Link aria-current={key === range ? "page" : undefined} className="account-tab" href={`/reading-history?range=${key}`} key={key}>
                {RANGE_LABEL[key]}
              </Link>
            ))}
          </nav>
        </div>
        <div className="panel account-card">
          <div className="account-row">
            <p className="font-medium text-[var(--ink)]">Time with the Quran</p>
            <p className="font-semibold text-[var(--brand)]">{formatDuration(totals.seconds)}</p>
          </div>
          <div aria-hidden="true" className="stat-bar mt-3"><span style={{ width: totals.activeDays ? "100%" : "0%" }} /></div>
          <dl className="account-row mt-4">
            <div><dt className="account-muted">Ayahs read</dt><dd className="font-medium">{totals.ayahs}</dd></div>
            <div><dt className="account-muted">Days read</dt><dd className="font-medium">{totals.activeDays}</dd></div>
          </dl>
          <p className="account-muted mt-3">Stats are approximate and may take a moment to appear.</p>
        </div>
      </section>

      <section aria-labelledby="history-title" className="account-section">
        <div className="account-row">
          <h2 className="account-section__title" id="history-title">Reading history, {year}</h2>
          <nav aria-label="Year" className="account-row">
            {year > 2000 ? <Link className="auth-link" href={`/reading-history?year=${year - 1}`}>{year - 1}</Link> : null}
            {year < thisYear ? <Link className="auth-link" href={`/reading-history?year=${year + 1}`}>{year + 1}</Link> : null}
          </nav>
        </div>
        <div className="account-grid">
          {months.map((entry) => (
            <Link
              aria-current={month === entry.month ? "true" : undefined}
              className="panel-tight account-card"
              href={`/reading-history?year=${year}&month=${entry.month}#month-detail`}
              key={entry.month}
            >
              <span className="account-muted block">{year}</span>
              <span className="block font-semibold text-[var(--ink)]">{MONTH_NAMES[entry.month - 1]}</span>
              <span className="account-muted block">{entry.activeDays ? `${entry.activeDays} days · ${formatDuration(entry.seconds)}` : "No reading"}</span>
            </Link>
          ))}
        </div>
        {monthDays ? (
          <div className="panel account-card" id="month-detail">
            <h3 className="font-semibold text-[var(--ink)]">{MONTH_NAMES[month - 1]} {year}</h3>
            {monthDays.length ? (
              <ul className="account-list mt-3">
                {monthDays.map((entry) => (
                  <li className="account-row" key={entry.day}>
                    <span>{entry.day}</span>
                    <span className="account-muted">{entry.ayahs} ayahs · {formatDuration(entry.seconds)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="account-muted mt-2">No reading recorded this month.</p>
            )}
          </div>
        ) : null}
      </section>
    </AccountPageShell>
  );
}

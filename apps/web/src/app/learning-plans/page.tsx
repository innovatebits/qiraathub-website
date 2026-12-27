import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { noIndex } from "@/lib/site/seo";
import { completePlanDayAction, enrollInPlanAction, leavePlanAction } from "@/app/actions/learning-plans";
import { AccountPageShell } from "@/components/account/AccountPageShell";
import { getSurahIndex } from "@qiraathub/quran-data/catalog";
import { getAccountGate } from "@/lib/auth/account-gate";
import { featureFlags } from "@/lib/features/features";
import { getLearningPlan, learningPlans, planProgress, type AyahRef } from "@/lib/personal/learning-plans";
import { getEnrollments } from "@/lib/personal/reading-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: noIndex,
  title: "My Learning Plans",
  description: "Reading plans you have joined and plans you can start.",
};

const errorMessages: Record<string, string> = {
  "feature-disabled": "That feature is not available right now.",
  invalid: "That request could not be completed. Please try again.",
};

export default async function LearningPlansPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!featureFlags.learningPlans) notFound();
  const params = await searchParams;
  const gate = await getAccountGate();
  const enrollments = gate.kind === "ok" ? await getEnrollments() : [];
  const surahs = getSurahIndex();
  const ref = (r: AyahRef) => `${surahs[r.surah - 1]?.nameTransliteration ?? `Surah ${r.surah}`} ${r.ayah}`;
  const joined = new Set(enrollments.map((e) => e.plan_slug));
  const available = learningPlans.filter((plan) => !joined.has(plan.slug));
  const errorMessage = params.error ? errorMessages[params.error] : undefined;

  return (
    <AccountPageShell gate={gate} signedOutText="Sign in to join a learning plan and track your progress." title="My Learning Plans">
      {errorMessage ? <p className="auth-banner auth-banner--error" role="alert">{errorMessage}</p> : null}

      <section aria-labelledby="enrolled-title" className="account-section">
        <h2 className="account-section__title" id="enrolled-title">Your plans</h2>
        {enrollments.length ? (
          <ul className="account-list">
            {enrollments.map((enrollment) => {
              const plan = getLearningPlan(enrollment.plan_slug);
              if (!plan) return null;
              const done = enrollment.completed_at !== null;
              const target = done ? null : plan.target(enrollment.current_day);
              const percent = Math.round(planProgress(plan, enrollment.current_day, done) * 100);
              return (
                <li className="panel account-card" key={enrollment.id}>
                  <h3 className="font-semibold text-[var(--ink)]">{plan.title}</h3>
                  <p className="account-muted">{done ? "Completed. Well done." : `Day ${enrollment.current_day} of ${plan.days}`}</p>
                  <div aria-label={`${percent}% complete`} className="stat-bar mt-3" role="img"><span style={{ width: `${percent}%` }} /></div>
                  {target ? (
                    <p className="mt-3 text-sm">
                      Today:{" "}
                      <Link className="auth-link" href={`/surah/${target.start.surah}#ayah-${target.start.ayah}`}>
                        {ref(target.start)}{target.end ? ` to ${ref(target.end)}` : " (whole surah)"}
                      </Link>
                    </p>
                  ) : null}
                  <div className="account-row mt-4">
                    {!done ? (
                      <form action={completePlanDayAction}>
                        <input name="slug" type="hidden" value={plan.slug} />
                        <button className="button-primary" type="submit">Mark day done</button>
                      </form>
                    ) : <span />}
                    <form action={leavePlanAction}>
                      <input name="slug" type="hidden" value={plan.slug} />
                      <button className="auth-link" type="submit">Leave plan</button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="account-muted">You are not enrolled in any learning plans yet.</p>
        )}
      </section>

      <section aria-labelledby="browse-title" className="account-section">
        <h2 className="account-section__title" id="browse-title">Browse plans</h2>
        {available.length ? (
          <ul className="account-list">
            {available.map((plan) => (
              <li className="panel-tight account-card account-row" key={plan.slug}>
                <div>
                  <h3 className="font-semibold text-[var(--ink)]">{plan.title}</h3>
                  <p className="account-muted">{plan.description}</p>
                </div>
                <form action={enrollInPlanAction}>
                  <input name="slug" type="hidden" value={plan.slug} />
                  <button className="button-secondary" type="submit">Start plan</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="account-muted">You have joined every available plan.</p>
        )}
      </section>
    </AccountPageShell>
  );
}

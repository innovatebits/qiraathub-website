"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PlanSlugSchema } from "@qiraathub/shared";
import { isFeatureEnabled } from "@/lib/features/features";
import { getLearningPlan } from "@/lib/personal/learning-plans";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { requireUser } from "@/lib/supabase/require-user";

async function context(formData: FormData) {
  if (!isFeatureEnabled("learningPlans")) redirect("/learning-plans?error=feature-disabled");
  if (!isSupabaseConfigured()) redirect("/sign-in?error=setup");
  const parsed = PlanSlugSchema.safeParse({ slug: formData.get("slug") });
  const plan = parsed.success ? getLearningPlan(parsed.data.slug) : undefined;
  if (!plan) redirect("/learning-plans?error=invalid");
  try {
    const { client, user } = await requireUser();
    return { client, user, plan };
  } catch {
    redirect("/sign-in?error=auth");
  }
}

export async function enrollInPlanAction(formData: FormData) {
  const { client, user, plan } = await context(formData);
  const { error } = await client
    .from("learning_plan_enrollments")
    .upsert({ user_id: user.id, plan_slug: plan.slug }, { onConflict: "user_id,plan_slug", ignoreDuplicates: true });
  if (error) redirect("/learning-plans?error=invalid");
  revalidatePath("/learning-plans");
  redirect("/learning-plans");
}

export async function leavePlanAction(formData: FormData) {
  const { client, user, plan } = await context(formData);
  const { error } = await client
    .from("learning_plan_enrollments")
    .delete()
    .eq("user_id", user.id)
    .eq("plan_slug", plan.slug);
  if (error) redirect("/learning-plans?error=invalid");
  revalidatePath("/learning-plans");
  redirect("/learning-plans");
}

/** Marks the current day done: moves to the next day, or completes the plan after its last day. */
export async function completePlanDayAction(formData: FormData) {
  const { client, user, plan } = await context(formData);
  const { data, error: lookupError } = await client
    .from("learning_plan_enrollments")
    .select("current_day, completed_at")
    .eq("user_id", user.id)
    .eq("plan_slug", plan.slug)
    .maybeSingle();
  if (lookupError || !data || data.completed_at) redirect("/learning-plans?error=invalid");

  const finished = data.current_day >= plan.days;
  const { error } = await client
    .from("learning_plan_enrollments")
    .update(finished ? { completed_at: new Date().toISOString() } : { current_day: data.current_day + 1 })
    .eq("user_id", user.id)
    .eq("plan_slug", plan.slug);
  if (error) redirect("/learning-plans?error=invalid");
  revalidatePath("/learning-plans");
  redirect("/learning-plans");
}

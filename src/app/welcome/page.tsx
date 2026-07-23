import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { computeBmi, bmiCategory, recommendPlanType } from "@/lib/recommend";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import { interpolate } from "@/i18n/interpolate";

export default async function WelcomePage() {
  const user = await requireUser();
  const locale = await getLocale();
  const dict = getDictionary(locale);

  if (!user.weightKg || !user.heightCm || !user.goal) {
    const [before, after] = dict.welcome.incompleteProfile.split("{profileLink}");
    return (
      <div>
        <h1>{interpolate(dict.welcome.greeting, { name: user.name })}</h1>
        <p>
          {before}
          <Link href="/profile">{dict.welcome.profileLink}</Link>
          {after}
        </p>
        <Link href="/" className="btn">
          {dict.welcome.goToDashboard}
        </Link>
      </div>
    );
  }

  const bmi = computeBmi(user.weightKg, user.heightCm);
  const category = bmiCategory(bmi) as "underweight" | "normal" | "overweight" | "obese";
  const categoryLabel = dict.bmiCategories[category];
  const planType = recommendPlanType(user.goal);
  const plan = await prisma.workoutPlan.findFirst({ where: { type: planType }, orderBy: { id: "asc" } });
  const goalLabel = dict.goals[user.goal];

  return (
    <div>
      <h1>{interpolate(dict.welcome.greeting, { name: user.name })}</h1>
      <p>{interpolate(dict.welcome.bmiLine, { bmi: bmi.toFixed(1), category: categoryLabel })}</p>

      {plan && (
        <div className="card">
          <span className="tag">{dict.welcome.recommendedForYou}</span>
          <h2>{plan.name}</h2>
          <p>{plan.description}</p>
          <p>
            {interpolate(dict.welcome.reasonLine, {
              goal: goalLabel,
              bmi: bmi.toFixed(1),
              category: categoryLabel,
            })}
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
            <Link href={`/workouts/${plan.id}`} className="btn">
              {dict.welcome.viewThisPlan}
            </Link>
            <Link href="/workouts" className="btn-secondary btn">
              {dict.welcome.browseAllInstead}
            </Link>
          </div>
        </div>
      )}

      <Link href="/" className="btn-secondary btn">
        {dict.welcome.skipToDashboard}
      </Link>
    </div>
  );
}

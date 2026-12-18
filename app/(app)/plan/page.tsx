import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PlanView } from "@/components/plan/PlanView";
import { loadPlan } from "@/lib/data/plan";
import { loadPrefs } from "@/lib/data/today";
import { getWeather } from "@/lib/weather";

export const metadata = { title: "Plan · Atelier" };

export default async function PlanPage() {
  const [data, { prefs }] = await Promise.all([loadPlan(), loadPrefs()]);
  if (!data) redirect("/login");
  const weather = await getWeather(prefs.latitude, prefs.longitude);
  return (
    <Suspense>
      <PlanView closet={data.closet} plans={data.plans} range={data.range} weather={weather} />
    </Suspense>
  );
}

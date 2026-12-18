import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ClosetView } from "@/components/closet/ClosetView";
import { loadCloset } from "@/lib/data/closet";
import { loadPrefs } from "@/lib/data/today";
import { getWeather } from "@/lib/weather";

export const metadata = { title: "Clóset · Atelier" };

export default async function ClosetPage() {
  const [data, { prefs }] = await Promise.all([loadCloset(), loadPrefs()]);
  if (!data) redirect("/login");
  // El clima se usa para pedir sugerencias de looks.
  const weather = await getWeather(prefs.latitude, prefs.longitude);
  return (
    <Suspense>
      <ClosetView data={data} weather={weather} />
    </Suspense>
  );
}

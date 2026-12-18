import { TodayView } from "@/components/today/TodayView";
import { loadToday } from "@/lib/data/today";
import { getWeather } from "@/lib/weather";

export default async function HoyPage() {
  const data = await loadToday();
  const weather = await getWeather(data.prefs.latitude, data.prefs.longitude);
  return <TodayView data={data} weather={weather} />;
}

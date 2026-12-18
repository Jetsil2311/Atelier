import { AppProvider } from "@/components/app/AppProvider";
import { TabBar } from "@/components/ui/TabBar";
import { loadPrefs } from "@/lib/data/today";
import { DEMO } from "@/lib/env";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { prefs } = await loadPrefs();
  return (
    <AppProvider initialPrefs={prefs} demo={DEMO}>
      <div className="app">
        {children}
        <TabBar />
      </div>
    </AppProvider>
  );
}

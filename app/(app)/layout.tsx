import { AppProvider } from "@/components/app/AppProvider";
import { TabBar } from "@/components/ui/TabBar";
import { loadPrefs } from "@/lib/data/today";
import { DEMO } from "@/lib/env";
import { imagesConfigured } from "@/lib/ai/images";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { prefs } = await loadPrefs();
  // Las fotos con IA solo se ofrecen si hay clave (y nunca en demo). La clave no sale del servidor.
  return (
    <AppProvider initialPrefs={prefs} demo={DEMO} aiImages={!DEMO && imagesConfigured()}>
      <div className="app">
        {children}
        <TabBar />
      </div>
    </AppProvider>
  );
}

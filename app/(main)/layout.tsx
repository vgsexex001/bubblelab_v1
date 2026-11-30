import { BottomNav } from "@/components/shell/BottomNav";
import { TopInstallBanner } from "@/components/shell/TopInstallBanner";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="magic-bg min-h-dvh pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-white">
      <TopInstallBanner />
      {children}
      <BottomNav />
    </div>
  );
}
import { BottomNav } from "@/components/shell/BottomNav";
import { TopInstallBanner } from "@/components/shell/TopInstallBanner";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="magic-bg min-h-screen pb-24 text-white">
      <TopInstallBanner />
      {children}
      <BottomNav />
    </div>
  );
}
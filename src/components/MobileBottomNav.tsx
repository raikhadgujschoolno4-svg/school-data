import { BarChart3, Building2, FolderKanban, Info, Users } from 'lucide-react';
import { AppScreen } from '../types/school';

interface MobileBottomNavProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
}

const MOBILE_TABS: Array<{
  screen: AppScreen;
  label: string;
  icon: typeof Building2;
}> = [
  { screen: AppScreen.SCHOOL_INFO, label: 'શાળા', icon: Building2 },
  { screen: AppScreen.STUDENT_SUMMARY, label: 'સારાંશ', icon: BarChart3 },
  { screen: AppScreen.STUDENT_DETAILS, label: 'વિદ્યાર્થી', icon: Users },
  { screen: AppScreen.ALL_TABS, label: 'શીટ્સ', icon: FolderKanban },
  { screen: AppScreen.ABOUT, label: 'માહિતી', icon: Info },
];

export function MobileBottomNav({ activeScreen, onNavigate }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="મોબાઇલ નેવિગેશન"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-16">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeScreen === tab.screen;
          return (
            <button
              key={tab.screen}
              type="button"
              onClick={() => onNavigate(tab.screen)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none ${
                isActive
                  ? 'text-[#2563EB] dark:text-blue-400 font-semibold'
                  : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.8} />
              <span className="text-[11px] leading-none whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

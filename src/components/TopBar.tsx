import { Moon, RefreshCw, Sun, WifiOff } from 'lucide-react';
import { AppScreen } from '../types/school';

interface TopBarProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  isDark: boolean;
  onToggleDark: () => void;
  isOnline: boolean;
}

const NAV_ITEMS: Array<{ screen: AppScreen; label: string }> = [
  { screen: AppScreen.SCHOOL_INFO, label: 'શાળાની માહિતી' },
  { screen: AppScreen.STUDENT_SUMMARY, label: 'વિદ્યાર્થી સારાંશ' },
  { screen: AppScreen.STUDENT_DETAILS, label: 'વિદ્યાર્થીની વિગત' },
  { screen: AppScreen.ALL_TABS, label: 'અન્ય માહિતી' },
  { screen: AppScreen.ABOUT, label: 'એપ વિશે' },
];

export function TopBar({
  activeScreen,
  onNavigate,
  onRefresh,
  isRefreshing,
  isDark,
  onToggleDark,
  isOnline,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate(AppScreen.SCHOOL_INFO)}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg min-h-[44px]"
        >
          <img
            src="/src/assets/images/school_app_icon_1796104791014.jpg"
            alt="School Information App"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-[#E2E8F0] dark:border-slate-700"
          />
          <span className="text-base sm:text-lg font-bold tracking-tight text-[#173B65] dark:text-white whitespace-nowrap">
            શાળા માહિતી એપ
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
        <nav
          aria-label="મુખ્ય મેનુ"
          className="hidden lg:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeScreen === item.screen;
            return (
              <button
                key={item.screen}
                type="button"
                onClick={() => onNavigate(item.screen)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded ${
                  isActive
                    ? 'text-[#2563EB] dark:text-blue-400 font-semibold'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#172B4D] dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563EB] dark:bg-blue-400 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Theme Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <span
              title="ઇન્ટરનેટ કનેક્શન નથી"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] dark:text-red-400 mr-1 whitespace-nowrap"
            >
              <WifiOff className="w-4 h-4" />
              <span className="hidden sm:inline">ઓફલાઇન</span>
            </span>
          )}

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'લાઇટ થીમ ચાલુ કરો' : 'ડાર્ક થીમ ચાલુ કરો'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#64748B] dark:text-slate-300 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 hover:text-[#173B65] dark:hover:text-white transition-colors"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] active:scale-[0.98] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'અપડેટ...' : 'રિફ્રેશ'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

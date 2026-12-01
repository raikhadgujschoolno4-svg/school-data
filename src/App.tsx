import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, WifiOff, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ExportModal } from './components/ExportModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { SheetsConnectionBanner } from './components/SheetsConnectionBanner';
import { TopBar } from './components/TopBar';
import { AboutScreen } from './screens/AboutScreen';
import { AllTabsScreen } from './screens/AllTabsScreen';
import { SchoolInfoScreen } from './screens/SchoolInfoScreen';
import { StudentDetailsScreen } from './screens/StudentDetailsScreen';
import { StudentSummaryScreen } from './screens/StudentSummaryScreen';
import {
  clearInMemoryAccessToken,
  disconnectGoogleAccount,
  getInMemoryAccessToken,
  initGoogleAuth,
  signInWithGoogleSheets,
} from './services/googleAuth';
import {
  clearSpreadsheetCache,
  DEFAULT_SPREADSHEET_ID,
  fetchSpreadsheetData,
  SpreadsheetFetchError,
} from './services/googleSheets';
import { mapSpreadsheetResponse } from './services/sheetMapper';
import { ExportScope } from './types/export';
import {
  AppScreen,
  StudentCategoryFilter,
  type MappedSpreadsheetData,
  type SheetErrorState,
  type StudentFilterCriteria,
} from './types/school';

const INITIAL_FILTERS: StudentFilterCriteria = {
  category: StudentCategoryFilter.ALL,
  selectedClass: '',
  searchQuery: '',
  genderFilter: 'all',
  completionFilter: 'all',
  sortBy: 'default',
};

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  const [activeScreen, setActiveScreen] = useState<AppScreen>(AppScreen.SCHOOL_INFO);
  const [filterCriteria, setFilterCriteria] = useState<StudentFilterCriteria>(INITIAL_FILTERS);

  const [data, setData] = useState<MappedSpreadsheetData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<SheetErrorState | null>(null);

  const [connectedEmail, setConnectedEmail] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isDark, setIsDark] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [exportInitialScope, setExportInitialScope] = useState<ExportScope>(
    ExportScope.CURRENT_SCREEN
  );
  const [selectedExplorerTabIndex, setSelectedExplorerTabIndex] = useState<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Online / offline network listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Android / Browser hardware back button support
  const navigateTo = useCallback((nextScreen: AppScreen) => {
    setActiveScreen((prev) => {
      if (prev !== nextScreen) {
        try {
          window.history.pushState({ screen: nextScreen }, '');
        } catch {
          // Ignore history errors in restricted environments
        }
      }
      return nextScreen;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    try {
      window.history.replaceState({ screen: AppScreen.SCHOOL_INFO }, '');
    } catch {
      // Ignore
    }

    const handlePopState = (event: PopStateEvent) => {
      const targetScreen = event.state?.screen as AppScreen | undefined;
      if (targetScreen) {
        setActiveScreen(targetScreen);
      } else {
        setActiveScreen((current) => {
          if (current === AppScreen.STUDENT_DETAILS) return AppScreen.STUDENT_SUMMARY;
          if (current === AppScreen.STUDENT_SUMMARY) return AppScreen.SCHOOL_INFO;
          return AppScreen.SCHOOL_INFO;
        });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const loadSpreadsheet = useCallback(
    async (options: { forceRefresh?: boolean; showSuccessToast?: boolean; tokenOverride?: string } = {}) => {
      const token = options.tokenOverride ?? getInMemoryAccessToken();
      if (options.forceRefresh) {
        clearSpreadsheetCache(DEFAULT_SPREADSHEET_ID);
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const raw = await fetchSpreadsheetData(DEFAULT_SPREADSHEET_ID, token, {
          forceRefresh: options.forceRefresh,
        });
        const mapped = mapSpreadsheetResponse(raw);
        setData(mapped);
        setErrorState(null);
        if (options.showSuccessToast) {
          showToast('Google Sheets માંથી તાજો ડેટા સફળતાપૂર્વક અપડેટ થયો!');
        }
      } catch (err) {
        if (err instanceof SpreadsheetFetchError) {
          if (err.state.code === 'AUTH_REQUIRED') {
            clearInMemoryAccessToken();
          }
          setErrorState(err.state);
        } else {
          setErrorState({
            code: 'API_ERROR',
            titleGu: 'ડેટા લાવવામાં સમસ્યા આવી',
            messageGu:
              err instanceof Error
                ? err.message
                : 'Google Sheets માંથી માહિતી મેળવી શકાઈ નથી. કૃપા કરીને ફરી પ્રયાસ કરો.',
          });
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [showToast]
  );

  // Initialize Google Auth listener and perform initial sheet fetch on mount
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setConnectedEmail(user.email || user.displayName || 'Google Account');
        void loadSpreadsheet({ forceRefresh: false, tokenOverride: token });
      },
      () => {
        setConnectedEmail(null);
      }
    );

    void loadSpreadsheet({ forceRefresh: false });

    return () => unsubscribe();
  }, [loadSpreadsheet]);

  const handleConnectGoogle = async () => {
    setIsConnecting(true);
    try {
      const result = await signInWithGoogleSheets();
      if (result) {
        setConnectedEmail(result.user.email || result.user.displayName || 'Google Account');
        await loadSpreadsheet({
          forceRefresh: true,
          showSuccessToast: true,
          tokenOverride: result.accessToken,
        });
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google સાઇન-ઇન વિન્ડો બંધ થઈ ગઈ હતી. ફરી પ્રયાસ કરો.'
          : 'Google Sheets સાથે જોડાણ થઈ શક્યું નથી. કૃપા કરીને ફરી પ્રયાસ કરો.';
      setErrorState({
        code: 'AUTH_REQUIRED',
        titleGu: 'Google Sheets જોડાણ પૂર્ણ થયું નથી',
        messageGu: message,
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    await disconnectGoogleAccount();
    setConnectedEmail(null);
    clearSpreadsheetCache(DEFAULT_SPREADSHEET_ID);
    setData(null);
    void loadSpreadsheet({ forceRefresh: true });
    showToast('Google એકાઉન્ટ સુરક્ષિત રીતે ડિસ્કનેક્ટ થયું.');
  };

  const handleSelectSummaryCategory = (
    category: StudentCategoryFilter,
    selectedClass?: string
  ) => {
    setFilterCriteria({
      ...INITIAL_FILTERS,
      category,
      selectedClass: selectedClass || '',
    });
    navigateTo(AppScreen.STUDENT_DETAILS);
  };

  const handleQuickSearchFromSummary = (query: string) => {
    setFilterCriteria({
      ...INITIAL_FILTERS,
      category: StudentCategoryFilter.ALL,
      searchQuery: query,
    });
    navigateTo(AppScreen.STUDENT_DETAILS);
  };

  const handleUpdateCriteria = (patch: Partial<StudentFilterCriteria>) => {
    setFilterCriteria((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilterCriteria(INITIAL_FILTERS);
  };

  const openExportModal = (scope: ExportScope = ExportScope.CURRENT_SCREEN) => {
    setExportInitialScope(scope);
    setIsExportOpen(true);
  };

  const activeExplorerTab = data?.tabs[selectedExplorerTabIndex] || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FC] dark:bg-slate-950 text-[#172B4D] dark:text-slate-100 transition-colors">
      <TopBar
        activeScreen={activeScreen}
        onNavigate={navigateTo}
        onRefresh={() => void loadSpreadsheet({ forceRefresh: true, showSuccessToast: true })}
        isRefreshing={isRefreshing}
        isDark={isDark}
        onToggleDark={() => setIsDark((d) => !d)}
        isOnline={isOnline}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12 space-y-5">
        {/* Offline Warning */}
        {!isOnline && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 flex items-center gap-3 text-sm text-[#DC2626] dark:text-red-300">
            <WifiOff className="w-5 h-5 shrink-0" />
            <span>
              ઇન્ટરનેટ કનેક્શન બંધ છે. તાજો Google Sheets ડેટા લાવવા માટે ઇન્ટરનેટ ચાલુ કરો.
            </span>
          </div>
        )}

        {/* Google Sheets Connection / Error Banner when needed */}
        {errorState && (
          <SheetsConnectionBanner
            error={errorState}
            spreadsheetId={DEFAULT_SPREADSHEET_ID}
            onConnectGoogle={handleConnectGoogle}
            onRetry={() => void loadSpreadsheet({ forceRefresh: true, showSuccessToast: true })}
            isConnecting={isConnecting}
          />
        )}

        {/* Active Screen Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScreen}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeScreen === AppScreen.SCHOOL_INFO && (
              <SchoolInfoScreen
                data={data}
                isLoading={isLoading}
                onNext={() => navigateTo(AppScreen.STUDENT_SUMMARY)}
                onOpenAllTabs={() => navigateTo(AppScreen.ALL_TABS)}
                onOpenExport={() => openExportModal(ExportScope.CURRENT_SCREEN)}
              />
            )}

            {activeScreen === AppScreen.STUDENT_SUMMARY && (
              <StudentSummaryScreen
                data={data}
                isLoading={isLoading}
                onBack={() => navigateTo(AppScreen.SCHOOL_INFO)}
                onSelectCategory={handleSelectSummaryCategory}
                onQuickSearch={handleQuickSearchFromSummary}
                onOpenExport={() => openExportModal(ExportScope.CURRENT_SCREEN)}
              />
            )}

            {activeScreen === AppScreen.STUDENT_DETAILS && (
              <StudentDetailsScreen
                data={data}
                criteria={filterCriteria}
                onUpdateCriteria={handleUpdateCriteria}
                onResetFilters={handleResetFilters}
                onBack={() => navigateTo(AppScreen.STUDENT_SUMMARY)}
                onOpenExport={() => openExportModal(ExportScope.FILTERED_RESULTS)}
              />
            )}

            {activeScreen === AppScreen.ALL_TABS && (
              <AllTabsScreen
                data={data}
                selectedTabIndex={selectedExplorerTabIndex}
                onSelectTabIndex={setSelectedExplorerTabIndex}
                onOpenExport={() => openExportModal(ExportScope.CURRENT_SCREEN)}
              />
            )}

            {activeScreen === AppScreen.ABOUT && (
              <AboutScreen
                spreadsheetId={DEFAULT_SPREADSHEET_ID}
                data={data}
                connectedEmail={connectedEmail}
                isConnecting={isConnecting}
                onConnectGoogle={handleConnectGoogle}
                onDisconnectGoogle={handleDisconnectGoogle}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Tab Navigation */}
      <MobileBottomNav activeScreen={activeScreen} onNavigate={navigateTo} />

      {/* Data Download / Export Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        data={data}
        context={{
          activeScreen,
          filterCriteria,
          activeTabInExplorer: activeExplorerTab,
        }}
        initialScope={exportInitialScope}
        onSuccessToast={showToast}
      />

      {/* Gujarati Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-xl bg-[#173B65] dark:bg-slate-800 text-white px-4 py-3 shadow-xl border border-white/10 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 text-[#4ADE80] shrink-0" />
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="સંદેશ બંધ કરો"
              className="p-1 rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

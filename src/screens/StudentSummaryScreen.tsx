import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FolderOpen,
  Search,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { SummarySkeleton } from '../components/SkeletonLoader';
import {
  StudentCategoryFilter,
  type MappedSpreadsheetData,
} from '../types/school';

interface StudentSummaryScreenProps {
  data: MappedSpreadsheetData | null;
  isLoading: boolean;
  onBack: () => void;
  onSelectCategory: (category: StudentCategoryFilter, selectedClass?: string) => void;
  onQuickSearch: (query: string) => void;
  onOpenExport: () => void;
}

interface SummaryCardConfig {
  id: string;
  category: StudentCategoryFilter;
  title: string;
  subtitle: string;
  count: number;
  icon: typeof Users;
  iconBg: string;
  iconColor: string;
  numberColor: string;
}

export function StudentSummaryScreen({
  data,
  isLoading,
  onBack,
  onSelectCategory,
  onQuickSearch,
  onOpenExport,
}: StudentSummaryScreenProps) {
  const [searchInput, setSearchInput] = useState('');

  if (isLoading && !data) {
    return <SummarySkeleton />;
  }

  const summary = data?.studentSummary;
  const cards: SummaryCardConfig[] = [];

  if (summary?.totalStudents !== null && summary?.totalStudents !== undefined) {
    cards.push({
      id: 'total',
      category: StudentCategoryFilter.ALL,
      title: 'કુલ વિદ્યાર્થીઓ',
      subtitle: 'બધા નોંધાયેલા વિદ્યાર્થીઓની યાદી',
      count: summary.totalStudents,
      icon: Users,
      iconBg: 'bg-[#EFF6FF] dark:bg-blue-950/60',
      iconColor: 'text-[#2563EB] dark:text-blue-400',
      numberColor: 'text-[#173B65] dark:text-blue-300',
    });
  }

  if (summary?.hasCompletionData && summary.completedCount !== null) {
    cards.push({
      id: 'completed',
      category: StudentCategoryFilter.COMPLETED,
      title: 'માહિતી ભરાવેલ વિદ્યાર્થીઓ',
      subtitle: 'પૂર્ણ વિગતો ધરાવતા વિદ્યાર્થીઓ',
      count: summary.completedCount,
      icon: CheckCircle2,
      iconBg: 'bg-green-50 dark:bg-green-950/50',
      iconColor: 'text-[#16A34A] dark:text-green-400',
      numberColor: 'text-[#16A34A] dark:text-green-400',
    });
  }

  if (summary?.hasCompletionData && summary.incompleteCount !== null) {
    cards.push({
      id: 'incomplete',
      category: StudentCategoryFilter.INCOMPLETE,
      title: 'માહિતી ન ભરાવેલ વિદ્યાર્થીઓ',
      subtitle: 'બાકી કે અપૂર્ણ વિગતો',
      count: summary.incompleteCount,
      icon: Clock,
      iconBg: 'bg-amber-50 dark:bg-amber-950/50',
      iconColor: 'text-[#F59E0B] dark:text-amber-400',
      numberColor: 'text-[#D97706] dark:text-amber-400',
    });
  }

  if (summary?.hasGenderData && summary.boysCount !== null) {
    cards.push({
      id: 'boys',
      category: StudentCategoryFilter.BOYS,
      title: 'કુમાર',
      subtitle: 'કુલ છોકરાઓની સંખ્યા અને યાદી',
      count: summary.boysCount,
      icon: User,
      iconBg: 'bg-[#EFF6FF] dark:bg-blue-950/60',
      iconColor: 'text-[#2563EB] dark:text-blue-400',
      numberColor: 'text-[#2563EB] dark:text-blue-400',
    });
  }

  if (summary?.hasGenderData && summary.girlsCount !== null) {
    cards.push({
      id: 'girls',
      category: StudentCategoryFilter.GIRLS,
      title: 'કન્યા',
      subtitle: 'કુલ છોકરીઓની સંખ્યા અને યાદી',
      count: summary.girlsCount,
      icon: UserCheck,
      iconBg: 'bg-pink-50 dark:bg-pink-950/50',
      iconColor: 'text-pink-600 dark:text-pink-400',
      numberColor: 'text-pink-600 dark:text-pink-400',
    });
  }

  if (summary?.hasBirthDateData && summary.birthDateCount !== null) {
    cards.push({
      id: 'dob',
      category: StudentCategoryFilter.BIRTH_DATE,
      title: 'જન્મ તારીખ',
      subtitle: 'જન્મ તારીખ મુજબ વિદ્યાર્થી માહિતી',
      count: summary.birthDateCount,
      icon: Calendar,
      iconBg: 'bg-indigo-50 dark:bg-indigo-950/50',
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      numberColor: 'text-indigo-600 dark:text-indigo-400',
    });
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      onQuickSearch(searchInput.trim());
    }
  };

  return (
    <div className="space-y-6">
      {/* Screen Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 text-sm font-semibold text-[#172B4D] dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>પાછા જાઓ</span>
          </button>

          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#172B4D] dark:text-white">
              વિદ્યાર્થી સારાંશ
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              વિદ્યાર્થીઓની માહિતી અને સંખ્યા
            </p>
          </div>
        </div>

        {/* Global Quick Search & Download */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          {data && data.students.length > 0 && (
            <form onSubmit={handleSearchSubmit} className="w-full sm:w-64">
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="વિદ્યાર્થી શોધો (નામ / ID)..."
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 text-sm text-[#172B4D] dark:text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </form>
          )}

          <button
            type="button"
            onClick={onOpenExport}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 text-sm font-semibold text-[#173B65] dark:text-slate-100 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-[#2563EB]" />
            <span>ડેટા ડાઉનલોડ કરો</span>
          </button>
        </div>
      </section>

      {/* Summary Cards Grid */}
      {cards.length > 0 ? (
        <section aria-label="વિદ્યાર્થી સારાંશ કાર્ડ્સ">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onSelectCategory(card.category)}
                  className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/50 dark:hover:border-blue-500/50 p-5 shadow-[0_2px_12px_rgba(23,59,101,0.05)] hover:shadow-[0_8px_24px_rgba(37,99,235,0.1)] active:scale-[0.99] transition-all duration-150 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div className="space-y-1 min-w-0">
                      <h2 className="text-sm sm:text-base font-bold text-[#172B4D] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                        {card.title}
                      </h2>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {card.subtitle}
                      </p>
                    </div>
                    <div
                      className={`w-11 h-11 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="flex items-end justify-between w-full pt-1">
                    <span className={`text-3xl sm:text-4xl font-bold tabular-nums ${card.numberColor}`}>
                      {card.count}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B] dark:text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                      વિગત જુઓ
                      <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#172B4D] dark:text-white">
            {data ? 'વિદ્યાર્થી સારાંશ ઉપલબ્ધ નથી' : 'Google Sheets જોડાણ બાકી છે'}
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
            {data
              ? 'આ સ્પ્રેડશીટમાં વિદ્યાર્થીઓના રેકોર્ડ્સ મળ્યા નથી. કૃપા કરીને "અન્ય માહિતી" ટેબમાં વર્કશીટ તપાસો.'
              : 'ઉપર આપેલા "Sign in with Google" બટન દ્વારા સ્પ્રેડશીટ જોડ્યા પછી અહીં વાસ્તવિક વિદ્યાર્થી આંકડા દેખાશે.'}
          </p>
        </section>
      )}

      {/* Class-wise Breakdown Section */}
      {summary && summary.hasClassData && summary.classBreakdown.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-[0_2px_12px_rgba(23,59,101,0.05)] overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800">
            <h2 className="text-base sm:text-lg font-bold text-[#172B4D] dark:text-white">
              વર્ગ પ્રમાણે વિદ્યાર્થીઓ
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              કોઈપણ ધોરણ કે વર્ગ પર ક્લિક કરીને તેની વિદ્યાર્થી યાદી જુઓ
            </p>
          </div>

          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {summary.classBreakdown.map((cls) => (
              <button
                key={cls.className}
                type="button"
                onClick={() => onSelectCategory(StudentCategoryFilter.BY_CLASS, cls.className)}
                className="w-full min-h-[60px] px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F5F7FC] dark:hover:bg-slate-800/60 transition-colors text-left"
              >
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-bold text-[#172B4D] dark:text-white truncate">
                    {cls.className}
                  </div>
                  <div className="text-xs text-[#64748B] dark:text-slate-400 flex flex-wrap items-center gap-2 mt-0.5 tabular-nums">
                    {summary.hasGenderData && (
                      <>
                        <span>કુમાર: {cls.boys}</span>
                        <span aria-hidden="true">·</span>
                        <span>કન્યા: {cls.girls}</span>
                      </>
                    )}
                    {summary.hasCompletionData && (
                      <>
                        {summary.hasGenderData && <span aria-hidden="true">·</span>}
                        <span>ભરાવેલ: {cls.completed}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-lg font-bold tabular-nums text-[#2563EB] dark:text-blue-400">
                    {cls.total}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#64748B]" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

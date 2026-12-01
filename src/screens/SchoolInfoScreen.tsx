import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Download,
  GraduationCap,
  Info,
  Landmark,
  MapPin,
  School,
  UserCheck,
} from 'lucide-react';
import { SchoolInfoSkeleton } from '../components/SkeletonLoader';
import type { MappedSpreadsheetData, SchoolFieldItem } from '../types/school';

interface SchoolInfoScreenProps {
  data: MappedSpreadsheetData | null;
  isLoading: boolean;
  onNext: () => void;
  onOpenAllTabs: () => void;
  onOpenExport: () => void;
}

function getFieldIcon(iconKey: SchoolFieldItem['iconKey']) {
  switch (iconKey) {
    case 'school':
      return School;
    case 'calendar':
      return Calendar;
    case 'class':
      return BookOpen;
    case 'village':
      return MapPin;
    case 'taluka':
      return Landmark;
    case 'teacher':
      return UserCheck;
    default:
      return Info;
  }
}

function formatDateTimeGu(isoString?: string): string {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('gu-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(isoString));
  } catch {
    return new Date(isoString).toLocaleString();
  }
}

export function SchoolInfoScreen({
  data,
  isLoading,
  onNext,
  onOpenAllTabs,
  onOpenExport,
}: SchoolInfoScreenProps) {
  if (isLoading && !data) {
    return <SchoolInfoSkeleton />;
  }

  const info = data?.schoolInfo;
  const coreFields: SchoolFieldItem[] = [
    {
      key: 'schoolName',
      label: 'શાળાનું નામ',
      value: info?.schoolName || '',
      iconKey: 'school',
    },
    {
      key: 'academicYear',
      label: 'શૈક્ષણિક વર્ષ',
      value: info?.academicYear || '',
      iconKey: 'calendar',
    },
    {
      key: 'standardAndClass',
      label: 'ધોરણ અને વર્ગ',
      value: info?.standardAndClass || '',
      iconKey: 'class',
    },
    {
      key: 'village',
      label: 'ગામ',
      value: info?.village || '',
      iconKey: 'village',
    },
    {
      key: 'taluka',
      label: 'તાલુકો',
      value: info?.taluka || '',
      iconKey: 'taluka',
    },
    {
      key: 'classTeacher',
      label: 'વર્ગ શિક્ષક',
      value: info?.classTeacher || '',
      iconKey: 'teacher',
    },
  ];

  // Filter out empty fields only if data IS loaded and has other values; if not loaded yet, show standard fields cleanly as awaiting data
  const visibleCoreFields =
    data && info?.hasAnyData
      ? coreFields.filter((f) => f.value.trim().length > 0)
      : coreFields;

  const extraFields = info?.extraFields || [];
  const allFields = [...visibleCoreFields, ...extraFields];

  return (
    <div className="space-y-6">
      {/* Premium Blue Gradient Header */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#173B65] via-[#1E4E8C] to-[#2563EB] text-white p-6 sm:p-8 shadow-[0_10px_30px_rgba(23,59,101,0.18)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shrink-0">
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                શાળાની માહિતી
              </h1>
              <p className="text-sm sm:text-base text-blue-100">
                શાળાની સંપૂર્ણ માહિતી
              </p>
            </div>
          </div>

          {data && (
            <div className="text-xs sm:text-sm text-blue-100/90 flex flex-col sm:items-end gap-1">
              <span className="font-medium text-white truncate max-w-[260px]">
                {data.spreadsheetTitle}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                અપડેટ: {formatDateTimeGu(data.fetchedAt)}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* School Profile Card */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-[0_2px_12px_rgba(23,59,101,0.05)] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#172B4D] dark:text-white">
              શાળા વિગતવાર પ્રોફાઇલ
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              {data
                ? `Google Sheets માંથી મળેલી કુલ ${allFields.length} વિગતો · ${data.tabs.length} વર્કશીટ ટેબ્સ`
                : 'Google Sheets સાથે જોડાયા પછી અહીં શાળાની સાચી માહિતી દેખાશે'}
            </p>
          </div>

          {data && data.tabs.length > 0 && (
            <button
              type="button"
              onClick={onOpenAllTabs}
              className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              બધી ટેબ્સ ({data.tabs.length})
            </button>
          )}
        </div>

        {allFields.length > 0 ? (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {allFields.map((field) => {
              const Icon = getFieldIcon(field.iconKey);
              const hasValue = field.value.trim().length > 0;
              return (
                <div
                  key={field.key}
                  className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 hover:bg-[#F5F7FC]/60 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-[#64748B] dark:text-slate-400">
                      {field.label}
                    </span>
                  </div>

                  <div className="pl-[54px] sm:pl-0 sm:text-right">
                    {hasValue ? (
                      <span className="text-base font-semibold text-[#172B4D] dark:text-white break-words">
                        {field.value}
                      </span>
                    ) : (
                      <span className="text-sm text-[#64748B]/80 dark:text-slate-500">
                        {data ? 'માહિતી ઉપલબ્ધ નથી' : 'જોડાણ બાકી છે'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-[#64748B] dark:text-slate-400">
            સ્પ્રેડશીટમાં શાળા પ્રોફાઇલના ખાસ કૉલમ મળ્યા નથી. તમે નીચેના બટનથી વિદ્યાર્થી સારાંશ અથવા "અન્ય માહિતી" માં બધી ટેબ્સ જોઈ શકો છો.
          </div>
        )}
      </section>

      {/* Primary Action CTA to Screen 2 & Download */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          {data
            ? `કુલ ${data.students.length} વિદ્યાર્થી રેકોર્ડ્સ ઉપલબ્ધ છે`
            : 'Google Sheets ડેટા લોડ થયા બાદ વિદ્યાર્થી સારાંશ જોઈ શકાશે'}
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={onOpenExport}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 text-sm sm:text-base font-semibold text-[#173B65] dark:text-slate-100 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-5 h-5 text-[#2563EB]" />
            <span>ડેટા ડાઉનલોડ કરો</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            className="min-h-[48px] px-7 py-3 rounded-xl bg-[#173B65] hover:bg-[#1e4a7e] dark:bg-[#2563EB] dark:hover:bg-[#1d4ed8] active:scale-[0.99] text-white text-base font-semibold inline-flex items-center justify-center gap-2.5 shadow-[0_6px_18px_rgba(23,59,101,0.22)] transition-all whitespace-nowrap"
          >
            <span>આગળ વધો</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

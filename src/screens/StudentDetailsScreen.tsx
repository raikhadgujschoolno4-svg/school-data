import {
  ArrowLeft,
  ArrowUpDown,
  Download,
  FilterX,
  Search,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  filterAndSortStudents,
  getCategoryTitleGu,
} from '../services/studentFilter';
import {
  CompletionState,
  GenderValue,
  StudentCategoryFilter,
  type MappedSpreadsheetData,
  type StudentFilterCriteria,
  type StudentRecord,
} from '../types/school';

interface StudentDetailsScreenProps {
  data: MappedSpreadsheetData | null;
  criteria: StudentFilterCriteria;
  onUpdateCriteria: (patch: Partial<StudentFilterCriteria>) => void;
  onResetFilters: () => void;
  onBack: () => void;
  onOpenExport: () => void;
}

export function StudentDetailsScreen({
  data,
  criteria,
  onUpdateCriteria,
  onResetFilters,
  onBack,
  onOpenExport,
}: StudentDetailsScreenProps) {
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);

  const students = data?.students || [];
  const summary = data?.studentSummary;
  const headers = data?.studentHeaders || [];
  const detected = data?.detectedColumns;

  const uniqueClasses = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set);
  }, [students]);

  const filteredStudents = useMemo(
    () => filterAndSortStudents(students, criteria),
    [students, criteria]
  );

  const categoryTitle = getCategoryTitleGu(criteria.category, criteria.selectedClass);

  const searchableHints = [
    detected?.nameHeader ? 'નામ' : null,
    detected?.rollNoHeader ? 'રોલ નંબર' : null,
    detected?.studentIdHeader ? 'ID' : null,
  ]
    .filter(Boolean)
    .join(', ');

  const hasActiveSecondaryFilters =
    criteria.searchQuery.trim().length > 0 ||
    criteria.genderFilter !== 'all' ||
    criteria.completionFilter !== 'all' ||
    criteria.selectedClass !== '' ||
    criteria.sortBy !== 'default' ||
    criteria.category !== StudentCategoryFilter.ALL;

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 text-sm font-semibold text-[#172B4D] dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>પાછા જાઓ</span>
          </button>

          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-[#172B4D] dark:text-white truncate">
              {categoryTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 tabular-nums">
              કુલ {filteredStudents.length} રેકોર્ડ દર્શાવેલ છે
              {students.length > 0 && filteredStudents.length !== students.length
                ? ` · કુલ ${students.length} માંથી`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasActiveSecondaryFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs sm:text-sm font-semibold text-[#DC2626] dark:text-red-400 inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
            >
              <FilterX className="w-4 h-4" />
              <span>ફિલ્ટર સાફ કરો</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenExport}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#173B65] hover:bg-[#1e4a7e] dark:bg-[#2563EB] dark:hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>ડેટા ડાઉનલોડ કરો</span>
          </button>
        </div>
      </section>

      {/* Search & Filters Card */}
      {students.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 sm:p-5 shadow-[0_2px_12px_rgba(23,59,101,0.04)] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={criteria.searchQuery}
                onChange={(e) => onUpdateCriteria({ searchQuery: e.target.value })}
                placeholder={
                  searchableHints
                    ? `શોધો (${searchableHints})...`
                    : 'વિદ્યાર્થી શોધો...'
                }
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#F5F7FC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-sm text-[#172B4D] dark:text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            {/* Class Filter (only if classes exist) */}
            {uniqueClasses.length > 0 && (
              <div className="md:col-span-3">
                <select
                  aria-label="ધોરણ/વર્ગ ફિલ્ટર"
                  value={criteria.selectedClass}
                  onChange={(e) =>
                    onUpdateCriteria({
                      selectedClass: e.target.value,
                      category:
                        criteria.category === StudentCategoryFilter.BY_CLASS && !e.target.value
                          ? StudentCategoryFilter.ALL
                          : criteria.category,
                    })
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F7FC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-sm text-[#172B4D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                >
                  <option value="">બધા ધોરણ / વર્ગ</option>
                  {uniqueClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Sort Select */}
            <div className={uniqueClasses.length > 0 ? 'md:col-span-4' : 'md:col-span-7'}>
              <div className="relative flex items-center">
                <ArrowUpDown className="w-4 h-4 text-[#64748B] absolute left-3.5 pointer-events-none" />
                <select
                  aria-label="ક્રમમાં ગોઠવો"
                  value={criteria.sortBy}
                  onChange={(e) =>
                    onUpdateCriteria({
                      sortBy: e.target.value as StudentFilterCriteria['sortBy'],
                    })
                  }
                  className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl bg-[#F5F7FC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-sm text-[#172B4D] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                >
                  <option value="default">મૂળ શીટ ક્રમ</option>
                  <option value="name_asc">નામ (ક થી જ્ઞ)</option>
                  <option value="name_desc">નામ (જ્ઞ થી ક)</option>
                  {detected?.rollNoHeader && <option value="roll_asc">રોલ નંબર મુજબ</option>}
                  {detected?.dobHeader && <option value="dob_asc">જન્મ તારીખ મુજબ</option>}
                </select>
              </div>
            </div>
          </div>

          {/* Segmented Filters (Gender & Completion) */}
          {(summary?.hasGenderData || summary?.hasCompletionData) && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {summary?.hasGenderData && (
                <div className="inline-flex items-center p-1 rounded-xl bg-[#F5F7FC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                  {[
                    { value: 'all', label: 'બધા' },
                    { value: GenderValue.KUMAR, label: 'કુમાર' },
                    { value: GenderValue.KANYA, label: 'કન્યા' },
                  ].map((opt) => {
                    const active = criteria.genderFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onUpdateCriteria({
                            genderFilter: opt.value as StudentFilterCriteria['genderFilter'],
                          })
                        }
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white dark:bg-slate-900 text-[#173B65] dark:text-white shadow-sm'
                            : 'text-[#64748B] dark:text-slate-400 hover:text-[#172B4D] dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {summary?.hasCompletionData && (
                <div className="inline-flex items-center p-1 rounded-xl bg-[#F5F7FC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                  {[
                    { value: 'all', label: 'બધી સ્થિતિ' },
                    { value: CompletionState.COMPLETED, label: 'ભરાવેલ' },
                    { value: CompletionState.INCOMPLETE, label: 'ન ભરાવેલ' },
                  ].map((opt) => {
                    const active = criteria.completionFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onUpdateCriteria({
                            completionFilter:
                              opt.value as StudentFilterCriteria['completionFilter'],
                          })
                        }
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white dark:bg-slate-900 text-[#173B65] dark:text-white shadow-sm'
                            : 'text-[#64748B] dark:text-slate-400 hover:text-[#172B4D] dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Results List */}
      {filteredStudents.length === 0 ? (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#172B4D] dark:text-white">
            {students.length === 0 ? 'કોઈ વિદ્યાર્થી રેકોર્ડ ઉપલબ્ધ નથી' : 'શોધ મુજબ કોઈ રેકોર્ડ મળ્યો નથી'}
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
            {students.length === 0
              ? 'Google Sheets જોડાણ પૂર્ણ થયા પછી અહીં વાસ્તવિક વિદ્યાર્થી માહિતી દેખાશે.'
              : 'શોધ શબ્દો અથવા ફિલ્ટર્સ બદલીને ફરી પ્રયાસ કરો.'}
          </p>
          {hasActiveSecondaryFilters && students.length > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1d4ed8] transition-colors"
            >
              બધા રેકોર્ડ જુઓ
            </button>
          )}
        </section>
      ) : (
        <>
          {/* Mobile Student Cards (< md) */}
          <section className="md:hidden space-y-3" aria-label="વિદ્યાર્થી કાર્ડ્સ">
            {filteredStudents.map((student) => {
              const displayFields = student.orderedHeaders.filter(
                (h) => (student.rawValues[h] || '').trim().length > 0
              );

              return (
                <article
                  key={student.id}
                  onClick={() => setSelectedStudent(student)}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 shadow-[0_2px_10px_rgba(23,59,101,0.04)] active:scale-[0.99] transition-transform cursor-pointer space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#172B4D] dark:text-white break-words">
                        {student.name}
                      </h3>
                      <div className="text-xs text-[#64748B] dark:text-slate-400 flex flex-wrap items-center gap-1.5 mt-1 tabular-nums">
                        {student.rollNo && <span>રોલ: {student.rollNo}</span>}
                        {student.rollNo && student.className && <span aria-hidden="true">·</span>}
                        {student.className && <span>{student.className}</span>}
                        {student.gender !== GenderValue.UNKNOWN && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                student.gender === GenderValue.KANYA
                                  ? 'text-pink-600 dark:text-pink-400 font-semibold'
                                  : 'text-[#2563EB] dark:text-blue-400 font-semibold'
                              }
                            >
                              {student.genderLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {student.completion !== CompletionState.UNKNOWN && (
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          student.completion === CompletionState.COMPLETED
                            ? 'text-[#16A34A] dark:text-green-400'
                            : 'text-[#D97706] dark:text-amber-400'
                        }`}
                      >
                        {student.completionLabel}
                      </span>
                    )}
                  </div>

                  {/* All Available Spreadsheet Fields */}
                  <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-slate-800 grid grid-cols-2 gap-x-4 gap-y-2">
                    {displayFields.slice(0, 6).map((header) => (
                      <div key={header} className="min-w-0">
                        <div className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                          {header}
                        </div>
                        <div className="text-xs font-semibold text-[#172B4D] dark:text-slate-100 break-words tabular-nums">
                          {student.rawValues[header]}
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </section>

          {/* Desktop & Tablet Table (>= md) */}
          <section className="hidden md:block rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-[0_2px_12px_rgba(23,59,101,0.05)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F7FC] dark:bg-slate-800/80 border-b border-[#E2E8F0] dark:border-slate-800">
                    <th className="px-4 py-3.5 text-xs font-bold text-[#173B65] dark:text-slate-200 whitespace-nowrap tabular-nums">
                      #
                    </th>
                    {headers.map((header) => (
                      <th
                        key={header}
                        className="px-4 py-3.5 text-xs font-bold text-[#173B65] dark:text-slate-200 whitespace-nowrap"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-sm">
                  {filteredStudents.map((student, index) => (
                    <tr
                      key={student.id}
                      onClick={() => setSelectedStudent(student)}
                      className="hover:bg-[#EFF6FF]/60 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 text-xs font-medium text-[#64748B] dark:text-slate-400 tabular-nums">
                        {index + 1}
                      </td>
                      {headers.map((header) => {
                        const val = student.rawValues[header] || '—';
                        return (
                          <td
                            key={header}
                            className="px-4 py-3 text-[#172B4D] dark:text-slate-100 whitespace-nowrap max-w-[240px] truncate tabular-nums"
                            title={val}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Student Full Record Modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[85vh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <UserRound className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#172B4D] dark:text-white truncate">
                    {selectedStudent.name}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                    શીટ: {selectedStudent.sourceTab}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="બંધ કરો"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F5F7FC] dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {selectedStudent.orderedHeaders.map((header) => {
                const value = selectedStudent.rawValues[header];
                return (
                  <div
                    key={header}
                    className="py-3 flex items-start justify-between gap-4 text-sm"
                  >
                    <span className="text-[#64748B] dark:text-slate-400 font-medium">
                      {header}
                    </span>
                    <span className="text-[#172B4D] dark:text-white font-semibold text-right break-words tabular-nums">
                      {value && value.trim().length > 0 ? value : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

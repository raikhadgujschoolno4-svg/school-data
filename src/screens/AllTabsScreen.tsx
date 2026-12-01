import { Download, FileSpreadsheet, Search, Table2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { MappedSpreadsheetData } from '../types/school';

interface AllTabsScreenProps {
  data: MappedSpreadsheetData | null;
  selectedTabIndex: number;
  onSelectTabIndex: (index: number) => void;
  onOpenExport: () => void;
}

export function AllTabsScreen({
  data,
  selectedTabIndex,
  onSelectTabIndex,
  onOpenExport,
}: AllTabsScreenProps) {
  const tabs = data?.tabs || [];
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (selectedTabIndex >= tabs.length && tabs.length > 0) {
      onSelectTabIndex(0);
    }
  }, [tabs.length, selectedTabIndex, onSelectTabIndex]);

  const activeTab = tabs[selectedTabIndex];

  const filteredRows = useMemo(() => {
    if (!activeTab) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeTab.rows;
    return activeTab.rows.filter((row) =>
      Object.values(row).some((val) => val.toLowerCase().includes(q))
    );
  }, [activeTab, searchQuery]);

  if (!data || tabs.length === 0) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
          <FileSpreadsheet className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold text-[#172B4D] dark:text-white">
          વર્કશીટ ટેબ્સ ઉપલબ્ધ નથી
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
          Google Sheets સાથે જોડાયા પછી સ્પ્રેડશીટની બધી જ વર્કશીટ ટેબ્સ અહીં આપોઆપ દેખાશે.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#172B4D] dark:text-white">
            અન્ય માહિતી (બધી વર્કશીટ ટેબ્સ)
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
            કુલ {tabs.length} વર્કશીટ ટેબ્સ મળી · ભવિષ્યમાં ઉમેરાતી નવી ટેબ્સ પણ અહીં આપોઆપ દેખાશે
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 text-sm font-semibold text-[#173B65] dark:text-slate-100 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 text-[#2563EB]" />
          <span>ડેટા ડાઉનલોડ કરો</span>
        </button>
      </section>

      {/* Interactive Tab Selector */}
      <section className="flex flex-wrap items-center gap-2">
        {tabs.map((tab, index) => {
          const isActive = index === selectedTabIndex;
          return (
            <button
              key={`${tab.sheetId}-${tab.title}`}
              type="button"
              onClick={() => {
                onSelectTabIndex(index);
                setSearchQuery('');
              }}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap border ${
                isActive
                  ? 'bg-[#173B65] dark:bg-[#2563EB] text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-[#172B4D] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-slate-800'
              }`}
            >
              {tab.title} ({tab.rows.length})
            </button>
          );
        })}
      </section>

      {activeTab && (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-[0_2px_12px_rgba(23,59,101,0.05)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Table2 className="w-5 h-5 text-[#2563EB]" />
              <div>
                <h2 className="text-base font-bold text-[#172B4D] dark:text-white">
                  {activeTab.title}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                  {activeTab.headers.length} કૉલમ · {filteredRows.length} પંક્તિઓ
                </p>
              </div>
            </div>

            {!activeTab.isEmpty && (
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="આ ટેબમાં શોધો..."
                  className="w-full min-h-[40px] pl-10 pr-3 py-1.5 rounded-xl bg-[#F5F7FC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-sm text-[#172B4D] dark:text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            )}
          </div>

          {activeTab.isEmpty ? (
            <div className="p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
              આ વર્કશીટ ટેબ હાલમાં ખાલી છે.
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
              શોધ મુજબ કોઈ ડેટા મળ્યો નથી.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {filteredRows.map((row, idx) => (
                  <div key={idx} className="p-4 space-y-2">
                    <div className="text-xs font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
                      ક્રમ #{idx + 1}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {activeTab.headers.map((header) => {
                        const val = row[header];
                        if (!val) return null;
                        return (
                          <div key={header} className="min-w-0">
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                              {header}
                            </div>
                            <div className="text-xs font-semibold text-[#172B4D] dark:text-white break-words tabular-nums">
                              {val}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F7FC] dark:bg-slate-800/80 border-b border-[#E2E8F0] dark:border-slate-800">
                      <th className="px-4 py-3 text-xs font-bold text-[#173B65] dark:text-slate-200 tabular-nums">
                        #
                      </th>
                      {activeTab.headers.map((header) => (
                        <th
                          key={header}
                          className="px-4 py-3 text-xs font-bold text-[#173B65] dark:text-slate-200 whitespace-nowrap"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-sm">
                    {filteredRows.map((row, idx) => (
                      <tr
                        key={idx}
                        className="hover:bg-[#EFF6FF]/50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-4 py-3 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                          {idx + 1}
                        </td>
                        {activeTab.headers.map((header) => (
                          <td
                            key={header}
                            className="px-4 py-3 text-[#172B4D] dark:text-slate-100 whitespace-nowrap max-w-[260px] truncate tabular-nums"
                            title={row[header] || ''}
                          >
                            {row[header] || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}

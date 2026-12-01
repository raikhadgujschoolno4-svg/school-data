import {
  AlertCircle,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  TableProperties,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildExportDataset,
  getAvailableExportOptions,
  runExport,
  type ExportContext,
} from '../services/exportService';
import { ExportFormat, ExportScope } from '../types/export';
import type { MappedSpreadsheetData } from '../types/school';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: MappedSpreadsheetData | null;
  context: ExportContext;
  initialScope?: ExportScope;
  onSuccessToast: (messageGu: string) => void;
}

const FORMAT_ITEMS: Array<{
  format: ExportFormat;
  titleGu: string;
  subtitleGu: string;
  badgeText: string;
  icon: typeof FileSpreadsheet;
  accentClass: string;
}> = [
  {
    format: ExportFormat.EXCEL,
    titleGu: 'Excel ફાઇલ',
    subtitleGu: 'બહુવિધ શીટ્સ અને ગુજરાતી કૉલમ સાથે',
    badgeText: '.XLSX',
    icon: FileSpreadsheet,
    accentClass: 'text-[#16A34A] bg-green-50 dark:bg-green-950/50',
  },
  {
    format: ExportFormat.PDF,
    titleGu: 'PDF રિપોર્ટ',
    subtitleGu: 'શાળા નામ, શૈક્ષણિક વર્ષ અને ગુજરાતી ફોન્ટ સાથે',
    badgeText: '.PDF',
    icon: FileText,
    accentClass: 'text-[#DC2626] bg-red-50 dark:bg-red-950/50',
  },
  {
    format: ExportFormat.CSV,
    titleGu: 'CSV ડેટા',
    subtitleGu: 'કોઈપણ સ્પ્રેડશીટ સોફ્ટવેરમાં ખોલવા યોગ્ય',
    badgeText: '.CSV',
    icon: TableProperties,
    accentClass: 'text-[#2563EB] bg-[#EFF6FF] dark:bg-blue-950/50',
  },
];

export function ExportModal({
  isOpen,
  onClose,
  data,
  context,
  initialScope = ExportScope.CURRENT_SCREEN,
  onSuccessToast,
}: ExportModalProps) {
  const options = useMemo(
    () => getAvailableExportOptions(data, context),
    [data, context]
  );

  const [selectedScope, setSelectedScope] = useState<ExportScope>(initialScope);
  const [isExporting, setIsExporting] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setProgressPercent(0);
    setProgressLabel('');

    const preferred = options.find((o) => o.scope === initialScope && o.available);
    if (preferred) {
      setSelectedScope(preferred.scope);
    } else {
      const firstAvailable = options.find((o) => o.available);
      if (firstAvailable) setSelectedScope(firstAvailable.scope);
    }
  }, [isOpen, initialScope, options]);

  if (!isOpen) return null;

  const selectedOption = options.find((o) => o.scope === selectedScope);

  const handleExport = async (format: ExportFormat) => {
    if (!data) {
      setErrorMessage('Google Sheets માંથી ડેટા લોડ થયા બાદ જ ડાઉનલોડ કરી શકાશે.');
      return;
    }

    setErrorMessage(null);
    setIsExporting(true);
    setProgressPercent(10);
    setProgressLabel('ડેટા તૈયાર થઈ રહ્યો છે...');

    try {
      const dataset = buildExportDataset(data, selectedScope, context);
      await runExport(dataset, format, (pct, statusGu) => {
        setProgressPercent(pct);
        setProgressLabel(statusGu);
      });

      const formatGu =
        format === ExportFormat.EXCEL
          ? 'Excel (.xlsx)'
          : format === ExportFormat.PDF
          ? 'PDF (.pdf)'
          : 'CSV (.csv)';
      onSuccessToast(`${formatGu} ફાઇલ સફળતાપૂર્વક ડાઉનલોડ થઈ!`);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'ફાઇલ ડાઉનલોડ કરવામાં ભૂલ આવી. કૃપા કરીને ફરી પ્રયાસ કરો.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => !isExporting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        className="w-full sm:max-w-xl max-h-[90vh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="export-modal-title"
                className="text-base sm:text-lg font-bold text-[#172B4D] dark:text-white truncate"
              >
                ડેટા ડાઉનલોડ કરો
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Google Sheets નો વાસ્તવિક ડેટા Excel, PDF અથવા CSV માં મેળવો
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            aria-label="બંધ કરો"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F5F7FC] dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {!data ? (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 p-4 flex items-start gap-3 text-sm text-[#172B4D] dark:text-amber-200">
              <AlertCircle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">Google Sheets ડેટા ઉપલબ્ધ નથી</div>
                <p className="text-xs text-[#64748B] dark:text-slate-300">
                  પહેલા "Sign in with Google" દ્વારા Google Sheets સાથે જોડાણ કરો, ત્યારબાદ અહીંથી Excel, PDF અને CSV ફાઇલો ડાઉનલોડ કરી શકાશે.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Step 1: Select Scope */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#64748B] dark:text-slate-400">
                  1. કયો ડેટા ડાઉનલોડ કરવો છે તે પસંદ કરો
                </div>
                <div className="max-h-56 overflow-y-auto rounded-xl border border-[#E2E8F0] dark:border-slate-800 divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {options.map((opt) => {
                    const isSelected = selectedScope === opt.scope;
                    return (
                      <button
                        key={opt.scope}
                        type="button"
                        disabled={!opt.available || isExporting}
                        onClick={() => setSelectedScope(opt.scope)}
                        className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                          !opt.available
                            ? 'opacity-45 cursor-not-allowed bg-slate-50 dark:bg-slate-900/50'
                            : isSelected
                            ? 'bg-[#EFF6FF] dark:bg-blue-950/40'
                            : 'hover:bg-[#F5F7FC] dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#172B4D] dark:text-white flex items-center gap-2">
                            <span className="truncate">{opt.labelGu}</span>
                          </div>
                          <div className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                            {opt.descriptionGu}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-xs font-bold tabular-nums text-[#173B65] dark:text-blue-300">
                            {opt.count}
                          </span>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                              isSelected
                                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                                : 'border-[#CBD5E1] dark:border-slate-600'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Progress Indicator */}
              {isExporting && (
                <div className="rounded-xl bg-[#F5F7FC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#173B65] dark:text-blue-300">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                      {progressLabel}
                    </span>
                    <span className="tabular-nums">{progressPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] transition-all duration-200"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {errorMessage && (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#DC2626] dark:text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Step 2: Format Selection Buttons */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#64748B] dark:text-slate-400">
                  2. ફાઇલ ફોર્મેટ પસંદ કરો અને ડાઉનલોડ કરો
                  {selectedOption ? ` (${selectedOption.count} રેકોર્ડ)` : ''}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {FORMAT_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const disabled = isExporting || !selectedOption?.available;
                    return (
                      <button
                        key={item.format}
                        type="button"
                        disabled={disabled}
                        onClick={() => void handleExport(item.format)}
                        className="group min-h-[76px] p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB] dark:hover:border-blue-500 hover:shadow-md active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all text-left flex sm:flex-col items-center sm:items-start justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 w-full justify-between">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.accentClass}`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="font-mono text-xs font-bold text-[#64748B] dark:text-slate-400 group-hover:text-[#2563EB]">
                            {item.badgeText}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#172B4D] dark:text-white">
                            {item.titleGu}
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-slate-400 leading-snug mt-0.5">
                            {item.subtitleGu}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import { AlertTriangle, FileSpreadsheet, RefreshCw, ShieldCheck } from 'lucide-react';
import type { SheetErrorState } from '../types/school';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SheetsConnectionBannerProps {
  error: SheetErrorState;
  spreadsheetId: string;
  onConnectGoogle: () => void;
  onRetry: () => void;
  isConnecting: boolean;
}

export function SheetsConnectionBanner({
  error,
  spreadsheetId,
  onConnectGoogle,
  onRetry,
  isConnecting,
}: SheetsConnectionBannerProps) {
  const isAuthIssue = error.code === 'AUTH_REQUIRED' || error.code === 'FORBIDDEN';

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 shadow-[0_2px_12px_rgba(23,59,101,0.06)] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
            isAuthIssue
              ? 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400'
              : 'bg-amber-50 dark:bg-amber-950/50 text-[#F59E0B]'
          }`}
        >
          {isAuthIssue ? (
            <FileSpreadsheet className="w-6 h-6" />
          ) : (
            <AlertTriangle className="w-6 h-6" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <h3 className="text-base sm:text-lg font-bold text-[#172B4D] dark:text-white">
            {error.titleGu}
          </h3>
          <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            {error.messageGu}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#173B65] dark:text-blue-300">
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
              માત્ર વાંચવા માટે (Read-Only) સુરક્ષિત જોડાણ
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono truncate max-w-[260px] sm:max-w-none">
              ID: {spreadsheetId}
            </span>
          </div>

          <div className="pt-3 flex flex-wrap items-center gap-3">
            {isAuthIssue && (
              <GoogleSignInButton
                onClick={onConnectGoogle}
                isLoading={isConnecting}
                label="Sign in with Google (Google Sheets જોડો)"
              />
            )}

            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F5F7FC] dark:bg-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 text-sm font-semibold text-[#172B4D] dark:text-slate-100 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              <span>ફરી પ્રયાસ કરો</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

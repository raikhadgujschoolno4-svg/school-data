import {
  CheckCircle2,
  FileSpreadsheet,
  LogOut,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import type { MappedSpreadsheetData } from '../types/school';

interface AboutScreenProps {
  spreadsheetId: string;
  data: MappedSpreadsheetData | null;
  connectedEmail: string | null;
  isConnecting: boolean;
  onConnectGoogle: () => void;
  onDisconnectGoogle: () => void;
}

export function AboutScreen({
  spreadsheetId,
  data,
  connectedEmail,
  isConnecting,
  onConnectGoogle,
  onDisconnectGoogle,
}: AboutScreenProps) {
  return (
    <div className="space-y-6">
      {/* App Identity Card */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-[0_2px_12px_rgba(23,59,101,0.05)] flex flex-col sm:flex-row sm:items-center gap-5">
        <img
          src="/src/assets/images/school_app_icon_1796104791014.jpg"
          alt="School Information App Icon"
          referrerPolicy="no-referrer"
          className="w-20 h-20 rounded-2xl object-cover border border-[#E2E8F0] dark:border-slate-700 shrink-0"
        />
        <div className="space-y-1.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#173B65] dark:text-white">
            School Information App (શાળા માહિતી એપ)
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            Google Sheets આધારિત Read-Only ગુજરાતી શાળા અને વિદ્યાર્થી માહિતી ડેશબોર્ડ.
          </p>
          <div className="text-xs text-[#64748B] dark:text-slate-400 flex flex-wrap items-center gap-2 pt-1">
            <span>જાહેરાત મુક્ત</span>
            <span aria-hidden="true">·</span>
            <span>માત્ર વાંચવા માટે (Read-Only)</span>
            <span aria-hidden="true">·</span>
            <span>Android APK તૈયાર</span>
          </div>
        </div>
      </section>

      {/* Google Sheets Connection & Privacy */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-[0_2px_12px_rgba(23,59,101,0.05)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#172B4D] dark:text-white">
              Google Sheets ડેટા સ્ત્રોત અને સુરક્ષા
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              સુરક્ષિત Read-Only એક્સેસ — ડેટામાં કોઈ ફેરફાર થતો નથી
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-sm">
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#64748B] dark:text-slate-400">Spreadsheet ID</span>
            <span className="font-mono text-xs sm:text-sm font-medium text-[#172B4D] dark:text-slate-200 break-all">
              {spreadsheetId}
            </span>
          </div>

          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#64748B] dark:text-slate-400">જોડાણ સ્થિતિ</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#172B4D] dark:text-white">
              {data ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  <span>જોડાયેલ છે ({data.tabs.length} ટેબ્સ · {data.students.length} વિદ્યાર્થીઓ)</span>
                </>
              ) : (
                <span className="text-[#D97706] dark:text-amber-400">જોડાણ બાકી છે</span>
              )}
            </span>
          </div>

          {connectedEmail && (
            <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[#64748B] dark:text-slate-400">જોડાયેલ Google એકાઉન્ટ</span>
              <span className="font-medium text-[#172B4D] dark:text-slate-200">
                {connectedEmail}
              </span>
            </div>
          )}
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          {connectedEmail ? (
            <button
              type="button"
              onClick={onDisconnectGoogle}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-semibold text-[#DC2626] dark:text-red-400 inline-flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Google એકાઉન્ટ ડિસ્કનેક્ટ કરો</span>
            </button>
          ) : (
            <GoogleSignInButton
              onClick={onConnectGoogle}
              isLoading={isConnecting}
              label="Sign in with Google"
            />
          )}
        </div>

        <div className="pt-2 flex items-start gap-2.5 text-xs text-[#64748B] dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            આ એપ ફક્ત Read-Only (`spreadsheets.readonly`) પરવાનગી વાપરે છે અને ટોકન ફક્ત મેમરીમાં રાખે છે. સામાન્ય શાળા વપરાશ માટે કોઈ અલગ રજીસ્ટ્રેશન કે પાસવર્ડ નથી; ખાનગી સ્પ્રેડશીટ હોવાથી Google Sheets વાંચવા માટે અધિકૃત એકાઉન્ટથી એકવાર પરવાનગી આપવી જરૂરી છે.
          </p>
        </div>
      </section>

      {/* Android APK Packaging Guide */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-[0_2px_12px_rgba(23,59,101,0.05)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#172B4D] dark:text-white">
              Android APK બનાવવાની પ્રક્રિયા (Capacitor)
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              capacitor.config.ts અને Android સ્પ્લેશ/આઇકન ગોઠવણી પ્રોજેક્ટમાં સામેલ છે
            </p>
          </div>
        </div>

        <ol className="space-y-3 text-sm text-[#172B4D] dark:text-slate-200 list-decimal pl-5">
          <li>
            પ્રોજેક્ટ ફોલ્ડરમાં Capacitor પેકેજો ઇન્સ્ટોલ કરો:{' '}
            <code className="font-mono text-xs bg-[#F5F7FC] dark:bg-slate-800 px-2 py-0.5 rounded">
              npm install @capacitor/core @capacitor/cli @capacitor/android
            </code>
          </li>
          <li>
            વેબ એપ બિલ્ડ કરો:{' '}
            <code className="font-mono text-xs bg-[#F5F7FC] dark:bg-slate-800 px-2 py-0.5 rounded">
              npm run build
            </code>
          </li>
          <li>
            Android પ્લેટફોર્મ ઉમેરો અને સિંક કરો:{' '}
            <code className="font-mono text-xs bg-[#F5F7FC] dark:bg-slate-800 px-2 py-0.5 rounded">
              npx cap add android && npx cap sync android
            </code>
          </li>
          <li>
            Android Studio ખોલો ({' '}
            <code className="font-mono text-xs bg-[#F5F7FC] dark:bg-slate-800 px-2 py-0.5 rounded">
              npx cap open android
            </code>{' '}
            ) અને{' '}
            <span className="font-semibold">Build → Generate Signed Bundle / APK</span>{' '}
            પસંદ કરીને keystore વડે Signed Release APK તૈયાર કરો.
          </li>
        </ol>
      </section>
    </div>
  );
}

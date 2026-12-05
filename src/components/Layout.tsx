import type { ReactNode } from 'react';
import {
  BookOpen,
  Cloud,
  Hammer,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Package,
  PackageCheck,
  Plus,
  Receipt,
  RotateCcw,
  Settings2,
  TrendingUp,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, type TranslationKey } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

export type ActiveTab =
  | 'dashboard'
  | 'parties'
  | 'clients'
  | 'materials'
  | 'income'
  | 'expenses'
  | 'cashbook'
  | 'assets'
  | 'setup';

interface LayoutProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onQuickAddEntry: () => void;
  isDemoMode: boolean;
  userEmail?: string | null;
  onSignOut: () => void;
  onResetDemo?: () => void;
  children: ReactNode;
}

const NAV_ITEMS: {
  id: ActiveTab;
  labelKey: TranslationKey;
  shortKey: TranslationKey;
  icon: LucideIcon;
  mobileNav?: boolean;
}[] = [
  { id: 'dashboard', labelKey: 'navDashboard', shortKey: 'navDashboardShort', icon: LayoutDashboard, mobileNav: true },
  { id: 'parties', labelKey: 'navParties', shortKey: 'navPartiesShort', icon: Users, mobileNav: true },
  { id: 'clients', labelKey: 'navClients', shortKey: 'navClientsShort', icon: Package, mobileNav: true },
  { id: 'materials', labelKey: 'navMaterial', shortKey: 'navMaterialShort', icon: PackageCheck, mobileNav: true },
  { id: 'income', labelKey: 'navIncome', shortKey: 'navIncomeShort', icon: TrendingUp, mobileNav: true },
  { id: 'expenses', labelKey: 'navExpenses', shortKey: 'navExpensesShort', icon: Receipt, mobileNav: true },
  { id: 'cashbook', labelKey: 'navCashbook', shortKey: 'navCashbookShort', icon: BookOpen, mobileNav: true },
  { id: 'assets', labelKey: 'navAssets', shortKey: 'navAssetsShort', icon: Wrench, mobileNav: true },
  { id: 'setup', labelKey: 'navSetup', shortKey: 'navSetupShort', icon: Settings2, mobileNav: false },
];

export function Layout({
  activeTab,
  onChangeTab,
  onQuickAddEntry,
  isDemoMode,
  userEmail,
  onSignOut,
  onResetDemo,
  children,
}: LayoutProps) {
  const { lang, setLang, t } = useI18n();
  const mobileNavItems = NAV_ITEMS.filter((item) => item.mobileNav);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow">
            <Hammer className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-base tracking-tight">{t('appName')}</div>
            <div className="text-[11px] text-slate-400">{t('appSubtitle')}</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t(item.labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          {/* Language Picker */}
          <div className="flex rounded-xl bg-slate-800 p-1 gap-1">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                  lang === opt.code
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-slate-800/80 px-3 py-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-200">
              {isDemoMode ? (
                <>
                  <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t('localDemoMode')}</span>
                </>
              ) : (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('supabaseCloudSync')}</span>
                </>
              )}
            </div>
            {userEmail && (
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                {userEmail}
              </div>
            )}
          </div>

          {isDemoMode && onResetDemo && (
            <button
              type="button"
              onClick={onResetDemo}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('resetDemoData')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-rose-950/60 hover:text-rose-200 border border-slate-700 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isDemoMode ? t('exitDemo') : t('signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-3 sm:px-4 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 md:hidden min-w-0">
            <div className="w-7 h-7 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
              <Hammer className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-slate-900 leading-tight truncate">
                {t('appName')}
              </div>
              <div className="text-[10px] font-medium text-slate-500 truncate">
                {isDemoMode ? t('demoBadgeShort') : t('cloudBadgeShort')}
              </div>
            </div>
          </div>

          <div className="hidden md:block">
            <h2 className="text-base font-bold text-slate-900">
              {t(NAV_ITEMS.find((n) => n.id === activeTab)?.labelKey ?? 'navDashboard')}
            </h2>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Compact Language Switcher in Top Bar */}
            <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  title={opt.label}
                  className={`px-1.5 sm:px-2 py-1 rounded-md text-[10px] sm:text-[11px] font-bold transition ${
                    lang === opt.code
                      ? 'bg-slate-900 text-amber-400'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onQuickAddEntry}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
              <span className="hidden sm:inline">{t('addEntry')}</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('setup')}
              title={t('navSetup')}
              className={`md:hidden p-1.5 rounded-lg border ${
                activeTab === 'setup'
                  ? 'border-amber-500 bg-amber-50 text-amber-700'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onSignOut}
              title={isDemoMode ? t('exitDemo') : t('signOut')}
              className="md:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 md:p-6 pb-20 md:pb-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom App Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 px-1 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-0.5 overflow-x-auto shadow-lg">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-lg min-w-[46px] shrink-0 transition ${
                active ? 'text-slate-950 bg-amber-100' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-amber-600' : ''}`} />
              <span className="text-[10px] font-semibold mt-0.5 leading-none">
                {t(item.shortKey)}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  IndianRupee,
  Plus,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  DashboardSummary,
  EntryType,
  LedgerEntry,
  PartyWithBalance,
} from '../types';
import { ENTRY_TYPE_META, formatINR } from '../lib/ledger';
import { getEntryTypeLabel, getPartyTypeLabel } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface DashboardViewProps {
  summary: DashboardSummary;
  parties: PartyWithBalance[];
  recentEntries: LedgerEntry[];
  onOpenParty: (partyId: string) => void;
  onAddEntryForParty: (partyId?: string, entryType?: EntryType) => void;
  onAddParty: () => void;
  onAddMaterialIn: () => void;
  onAddIncome: () => void;
  onAddExpense: () => void;
  onGoToTab: (
    tab:
      | 'parties'
      | 'clients'
      | 'assets'
      | 'cashbook'
      | 'materials'
      | 'income'
      | 'expenses'
  ) => void;
}

export function DashboardView({
  summary,
  parties,
  recentEntries,
  onOpenParty,
  onAddEntryForParty,
  onAddParty,
  onAddMaterialIn,
  onAddIncome,
  onAddExpense,
  onGoToTab,
}: DashboardViewProps) {
  const { lang, t } = useI18n();
  const partyMap = new Map(parties.map((p) => [p.id, p]));

  const topReceivables = parties
    .filter((p) => p.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 4);

  const topPayables = parties
    .filter((p) => p.balance < 0)
    .sort((a, b) => a.balance - b.balance)
    .slice(0, 4);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Primary Financial KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <div className="rounded-2xl bg-emerald-600 text-white p-3 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between text-emerald-100 text-[10px] sm:text-xs font-semibold gap-1">
            <span className="truncate">{t('moneyToReceive')}</span>
            <ArrowDownLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1.5 text-lg sm:text-2xl font-bold tracking-tight">
            {formatINR(summary.totalToReceive)}
          </div>
          <div className="mt-0.5 text-[11px] sm:text-xs text-emerald-100">
            {t('fromPeople')} {summary.receivablePartiesCount}{' '}
            {summary.receivablePartiesCount === 1 ? t('person') : t('people')}
          </div>
        </div>

        <div className="rounded-2xl bg-rose-600 text-white p-3 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between text-rose-100 text-[10px] sm:text-xs font-semibold gap-1">
            <span className="truncate">{t('moneyToGive')}</span>
            <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1.5 text-lg sm:text-2xl font-bold tracking-tight">
            {formatINR(summary.totalToPay)}
          </div>
          <div className="mt-0.5 text-[11px] sm:text-xs text-rose-100">
            {t('toPeople')} {summary.payablePartiesCount}{' '}
            {summary.payablePartiesCount === 1 ? t('person') : t('people')}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-3 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-[10px] sm:text-xs font-semibold gap-1">
            <span className="truncate">{t('netBalance')}</span>
            <IndianRupee className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
          </div>
          <div
            className={`mt-1.5 text-lg sm:text-2xl font-bold tracking-tight ${
              summary.netPosition >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {summary.netPosition >= 0 ? '+' : '-'}
            {formatINR(Math.abs(summary.netPosition))}
          </div>
          <div className="mt-0.5 text-[11px] sm:text-xs text-slate-500">
            {summary.netPosition >= 0 ? t('netReceivable') : t('netPayable')}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onGoToTab('assets')}
          className="text-left rounded-2xl bg-slate-900 text-white p-3 sm:p-4 shadow-xs hover:bg-slate-800 transition"
        >
          <div className="flex items-center justify-between text-slate-300 text-[10px] sm:text-xs font-semibold gap-1">
            <span className="truncate">{t('factoryAssets')}</span>
            <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
          </div>
          <div className="mt-1.5 text-lg sm:text-2xl font-bold tracking-tight">
            {formatINR(summary.totalAssetValue)}
          </div>
          <div className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
            {summary.activeAssetsCount} {t('running')} ·{' '}
            {summary.maintenanceAssetsCount} {t('inRepair')}
          </div>
        </button>
      </div>

      {/* Today Cash Summary + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs font-semibold text-slate-500">
                {t('receivedToday')}
              </div>
              <div className="text-lg font-bold text-emerald-700 mt-0.5">
                +{formatINR(summary.todayIn)}
              </div>
            </div>
            <div className="h-9 w-px bg-slate-200" />
            <div>
              <div className="text-xs font-semibold text-slate-500">
                {t('paidToday')}
              </div>
              <div className="text-lg font-bold text-rose-700 mt-0.5">
                -{formatINR(summary.todayOut)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onAddEntryForParty(undefined, 'SALE_CREDIT')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('recordBillSale')}</span>
            </button>
            <button
              type="button"
              onClick={onAddMaterialIn}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('materialInKg')}</span>
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('clients')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('clientBoxes')}</span>
            </button>
            <button
              type="button"
              onClick={onAddIncome}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('addIncome')}</span>
            </button>
            <button
              type="button"
              onClick={onAddExpense}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('addExpense')}</span>
            </button>
            <button
              type="button"
              onClick={onAddParty}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t('addPerson')}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onGoToTab('parties')}
          className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-left hover:bg-amber-100/70 transition flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-bold text-amber-900 uppercase tracking-wide">
              {t('allPartyLedgers')}
            </div>
            <div className="text-sm font-semibold text-amber-950 mt-1">
              {parties.length} {t('people')}
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-amber-700 shrink-0" />
        </button>
      </div>

      {/* Pending Receivables & Payables Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {t('pendingToReceiveBuyers')}
            </h3>
            <button
              type="button"
              onClick={() => onGoToTab('parties')}
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              {t('viewAll')}
            </button>
          </div>

          {topReceivables.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              {t('allSettled')}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {topReceivables.map((party) => (
                <button
                  key={party.id}
                  type="button"
                  onClick={() => onOpenParty(party.id)}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 text-left transition"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {party.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {getPartyTypeLabel(lang, party.party_type)}
                      {party.city_or_address ? ` · ${party.city_or_address}` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-emerald-700">
                      {formatINR(party.balance)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {t('toReceive')}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {t('pendingToGiveSuppliers')}
            </h3>
            <button
              type="button"
              onClick={() => onGoToTab('parties')}
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              {t('viewAll')}
            </button>
          </div>

          {topPayables.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              {t('allSettled')}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {topPayables.map((party) => (
                <button
                  key={party.id}
                  type="button"
                  onClick={() => onOpenParty(party.id)}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 text-left transition"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {party.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {getPartyTypeLabel(lang, party.party_type)}
                      {party.city_or_address ? ` · ${party.city_or_address}` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-rose-700">
                      {formatINR(Math.abs(party.balance))}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {t('toGive')}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Ledger Activity */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {t('recentEntries')}
          </h3>
          <button
            type="button"
            onClick={() => onGoToTab('cashbook')}
            className="text-xs font-semibold text-amber-700 hover:underline"
          >
            {t('openCashbook')}
          </button>
        </div>

        {recentEntries.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            {t('addEntry')}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentEntries.slice(0, 6).map((entry) => {
              const party = partyMap.get(entry.party_id);
              const meta = ENTRY_TYPE_META[entry.entry_type];
              return (
                <div
                  key={entry.id}
                  onClick={() => party && onOpenParty(party.id)}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {party?.name ?? 'Unknown'}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                      >
                        {getEntryTypeLabel(lang, entry.entry_type)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {entry.entry_date} · {entry.payment_mode}
                      {entry.item_summary ? ` · ${entry.item_summary}` : ''}
                    </div>
                  </div>
                  <div className={`text-sm font-bold shrink-0 ${meta.amountClass}`}>
                    {formatINR(entry.amount)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

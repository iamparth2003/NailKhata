import { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import type { EntryType, LedgerEntry, Party, PaymentMode } from '../types';
import { ENTRY_TYPE_META, formatINR, PAYMENT_MODES } from '../lib/ledger';
import { getEntryTypeLabel, getPaymentModeLabel } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface CashbookViewProps {
  entries: LedgerEntry[];
  parties: Party[];
  onOpenParty: (partyId: string) => void;
  onAddEntry: () => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

export function CashbookView({
  entries,
  parties,
  onOpenParty,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
}: CashbookViewProps) {
  const { lang, t } = useI18n();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | EntryType>('ALL');
  const [modeFilter, setModeFilter] = useState<'ALL' | PaymentMode>('ALL');

  const partyMap = useMemo(
    () => new Map(parties.map((p) => [p.id, p])),
    [parties]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (typeFilter !== 'ALL' && entry.entry_type !== typeFilter) return false;
      if (modeFilter !== 'ALL' && entry.payment_mode !== modeFilter)
        return false;
      if (q) {
        const partyName = partyMap.get(entry.party_id)?.name ?? '';
        const text = `${partyName} ${entry.item_summary} ${entry.notes}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [entries, typeFilter, modeFilter, search, partyMap]);

  const totals = useMemo(() => {
    let cashIn = 0;
    let cashOut = 0;
    let creditSales = 0;
    let creditPurchases = 0;
    for (const e of filtered) {
      if (e.entry_type === 'PAYMENT_IN') cashIn += e.amount;
      if (e.entry_type === 'PAYMENT_OUT') cashOut += e.amount;
      if (e.entry_type === 'SALE_CREDIT') creditSales += e.amount;
      if (e.entry_type === 'PURCHASE_CREDIT') creditPurchases += e.amount;
    }
    return { cashIn, cashOut, creditSales, creditPurchases };
  }, [filtered]);

  function handleExportAllCsv() {
    const escapeCell = (v: string | number) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      ['Date', 'Party', 'Entry Type', 'Mode', 'Item Summary', 'Notes', 'Amount (INR)'].join(','),
      ...filtered.map((e) =>
        [
          escapeCell(e.entry_date),
          escapeCell(partyMap.get(e.party_id)?.name ?? 'Unknown'),
          escapeCell(ENTRY_TYPE_META[e.entry_type].label),
          escapeCell(e.payment_mode),
          escapeCell(e.item_summary),
          escapeCell(e.notes),
          escapeCell(e.amount),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nailkhata_all_entries.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* Totals Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-slate-200 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('paymentsReceivedKpi')}
          </div>
          <div className="text-lg font-bold text-teal-700 mt-0.5">
            {formatINR(totals.cashIn)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('paymentsGivenKpi')}
          </div>
          <div className="text-lg font-bold text-orange-700 mt-0.5">
            {formatINR(totals.cashOut)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('creditBillsSalesKpi')}
          </div>
          <div className="text-lg font-bold text-emerald-700 mt-0.5">
            {formatINR(totals.creditSales)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('purchasesOwedKpi')}
          </div>
          <div className="text-lg font-bold text-rose-700 mt-0.5">
            {formatINR(totals.creditPurchases)}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchCashbookPlaceholder')}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportAllCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>{t('exportCsv')}</span>
          </button>

          <button
            type="button"
            onClick={onAddEntry}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{t('newEntry')}</span>
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'ALL', label: t('allTypes') },
            { id: 'SALE_CREDIT', label: t('soldBill') },
            { id: 'PAYMENT_IN', label: t('gotMoney') },
            { id: 'PURCHASE_CREDIT', label: t('boughtOwe') },
            { id: 'PAYMENT_OUT', label: t('paidMoney') },
          ] as const
        ).map((tp) => (
          <button
            key={tp.id}
            type="button"
            onClick={() => setTypeFilter(tp.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              typeFilter === tp.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tp.label}
          </button>
        ))}

        <select
          value={modeFilter}
          onChange={(e) =>
            setModeFilter(e.target.value as 'ALL' | PaymentMode)
          }
          className="px-3 py-1.5 rounded-full text-xs font-semibold border border-slate-200 bg-white text-slate-700"
        >
          <option value="ALL">{t('allModes')}</option>
          {PAYMENT_MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {getPaymentModeLabel(lang, m.value)}
            </option>
          ))}
        </select>
      </div>

      {/* Entries List */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No matching entries found.
          </div>
        ) : (
          filtered.map((entry) => {
            const party = partyMap.get(entry.party_id);
            const meta = ENTRY_TYPE_META[entry.entry_type];
            return (
              <div
                key={entry.id}
                className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50"
              >
                <div
                  onClick={() => party && onOpenParty(party.id)}
                  className="min-w-0 flex-1 cursor-pointer space-y-1"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-slate-900">
                      {party?.name ?? 'Unknown Party'}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                    >
                      {getEntryTypeLabel(lang, entry.entry_type)}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {getPaymentModeLabel(lang, entry.payment_mode)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {entry.entry_date}
                    {entry.item_summary ? ` · ${entry.item_summary}` : ''}
                    {entry.notes ? ` · ${entry.notes}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className={`text-sm font-bold ${meta.amountClass}`}>
                    {formatINR(entry.amount)}
                  </div>
                  <button
                    type="button"
                    onClick={() => onEditEntry(entry)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Edit entry"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Delete this entry?')) {
                        void onDeleteEntry(entry.id);
                      }
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

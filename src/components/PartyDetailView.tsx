import { useMemo } from 'react';
import {
  ArrowLeft,
  Download,
  Edit3,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import type { EntryType, LedgerEntry, Party } from '../types';
import {
  buildRunningLedger,
  buildWhatsAppReminderUrl,
  ENTRY_TYPE_META,
  exportLedgerToCsv,
  formatINR,
} from '../lib/ledger';
import {
  getEntryTypeLabel,
  getPartyTypeLabel,
  getPaymentModeLabel,
} from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface PartyDetailViewProps {
  party: Party;
  entries: LedgerEntry[];
  onBack: () => void;
  onAddEntry: (entryType: EntryType) => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onEditParty: () => void;
  onDeleteParty: () => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

export function PartyDetailView({
  party,
  entries,
  onBack,
  onAddEntry,
  onEditEntry,
  onEditParty,
  onDeleteParty,
  onDeleteEntry,
}: PartyDetailViewProps) {
  const { lang, t } = useI18n();
  const rowsAsc = useMemo(
    () => buildRunningLedger(party.opening_balance, entries),
    [party.opening_balance, entries]
  );

  const rowsDesc = useMemo(() => [...rowsAsc].reverse(), [rowsAsc]);

  const currentBalance =
    rowsAsc.length > 0
      ? rowsAsc[rowsAsc.length - 1].running_balance
      : party.opening_balance;

  const whatsappUrl = buildWhatsAppReminderUrl(party, currentBalance);

  function handleExportCsv() {
    const csv = exportLedgerToCsv(party.name, party.opening_balance, rowsAsc);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${party.name.replace(/\s+/g, '_').toLowerCase()}_ledger.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* Top Breadcrumb + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('backToParties')}</span>
        </button>

        <div className="flex items-center gap-2">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t('whatsappReminder')}</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('csv')}</span>
          </button>
          <button
            type="button"
            onClick={onEditParty}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            title="Edit Party"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  `Delete ${party.name} and all their ledger entries?`
                )
              ) {
                void onDeleteParty();
              }
            }}
            className="p-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600"
            title="Delete Party"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Party Summary Card */}
      <div className="rounded-2xl bg-slate-900 text-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold">{party.name}</h2>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-amber-300 border border-slate-700">
              {getPartyTypeLabel(lang, party.party_type)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            {party.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" />
                {party.phone}
              </span>
            )}
            {party.city_or_address && <span>{party.city_or_address}</span>}
            {party.gst_or_note && (
              <span className="text-slate-400">{party.gst_or_note}</span>
            )}
          </div>
        </div>

        <div className="sm:text-right">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
            {t('currentBalance')}
          </div>
          <div
            className={`text-2xl font-bold mt-0.5 ${
              currentBalance > 0
                ? 'text-emerald-400'
                : currentBalance < 0
                  ? 'text-rose-400'
                  : 'text-slate-200'
            }`}
          >
            {formatINR(Math.abs(currentBalance))}
          </div>
          <div className="text-xs text-slate-300">
            {currentBalance > 0
              ? t('youWillReceive')
              : currentBalance < 0
                ? t('youNeedToGive')
                : t('allSettled')}
          </div>
        </div>
      </div>

      {/* Quick Entry Action Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => onAddEntry('SALE_CREDIT')}
          className="p-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-left shadow-xs transition"
        >
          <div className="flex items-center gap-1 text-xs font-bold">
            <Plus className="w-3.5 h-3.5" />
            <span>{t('soldBill')}</span>
          </div>
          <div className="text-[11px] text-emerald-100 mt-0.5">
            + {t('toReceive')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onAddEntry('PAYMENT_IN')}
          className="p-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-left shadow-xs transition"
        >
          <div className="flex items-center gap-1 text-xs font-bold">
            <Plus className="w-3.5 h-3.5" />
            <span>{t('gotMoney')}</span>
          </div>
          <div className="text-[11px] text-teal-100 mt-0.5">
            {t('receivedCashUpi')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onAddEntry('PURCHASE_CREDIT')}
          className="p-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-left shadow-xs transition"
        >
          <div className="flex items-center gap-1 text-xs font-bold">
            <Plus className="w-3.5 h-3.5" />
            <span>{t('boughtOwe')}</span>
          </div>
          <div className="text-[11px] text-rose-100 mt-0.5">+ {t('toGive')}</div>
        </button>

        <button
          type="button"
          onClick={() => onAddEntry('PAYMENT_OUT')}
          className="p-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-left shadow-xs transition"
        >
          <div className="flex items-center gap-1 text-xs font-bold">
            <Plus className="w-3.5 h-3.5" />
            <span>{t('paidMoney')}</span>
          </div>
          <div className="text-[11px] text-orange-100 mt-0.5">
            {t('gaveCashUpi')}
          </div>
        </button>
      </div>

      {/* Ledger History */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {t('entryHistory')} ({rowsDesc.length})
          </h3>
          <span className="text-xs text-slate-500">
            {t('opening')}:{' '}
            <strong>
              {party.opening_balance >= 0 ? `${t('toReceive')} ` : `${t('toGive')} `}
              {formatINR(Math.abs(party.opening_balance))}
            </strong>
          </span>
        </div>

        {rowsDesc.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No entries recorded for {party.name} yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rowsDesc.map((row) => {
              const meta = ENTRY_TYPE_META[row.entry_type];
              return (
                <div
                  key={row.id}
                  className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                      >
                        {getEntryTypeLabel(lang, row.entry_type)}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {getPaymentModeLabel(lang, row.payment_mode)}
                      </span>
                      <span className="text-xs text-slate-500">
                        {row.entry_date}
                      </span>
                    </div>

                    {row.item_summary && (
                      <div className="text-sm font-medium text-slate-900">
                        {row.item_summary}
                      </div>
                    )}
                    {row.notes && (
                      <div className="text-xs text-slate-500">{row.notes}</div>
                    )}
                  </div>

                  <div className="flex items-start gap-3 shrink-0">
                    <div className="text-right">
                      <div className={`text-sm font-bold ${meta.amountClass}`}>
                        {row.signed_delta >= 0 ? '+' : '-'}
                        {formatINR(row.amount)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Bal:{' '}
                        <span className="font-semibold text-slate-700">
                          {formatINR(Math.abs(row.running_balance))}{' '}
                          {row.running_balance > 0
                            ? 'Rec'
                            : row.running_balance < 0
                              ? 'Pay'
                              : ''}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onEditEntry(row)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Edit entry"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Delete this ledger entry?')) {
                          void onDeleteEntry(row.id);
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
            })}
          </div>
        )}
      </div>
    </div>
  );
}

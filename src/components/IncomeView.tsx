import { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import type { Income, IncomeBillingType } from '../types';
import {
  computeIncomeSummary,
  formatINR,
  INCOME_BILLING_META,
} from '../lib/ledger';
import { getBillingTypeLabel, getPaymentModeLabel } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface IncomeViewProps {
  incomes: Income[];
  onAddIncome: () => void;
  onEditIncome: (income: Income) => void;
  onDeleteIncome: (incomeId: string) => Promise<void>;
}

export function IncomeView({
  incomes,
  onAddIncome,
  onEditIncome,
  onDeleteIncome,
}: IncomeViewProps) {
  const { lang, t } = useI18n();
  const [search, setSearch] = useState('');
  const [billingFilter, setBillingFilter] = useState<'ALL' | IncomeBillingType>(
    'ALL'
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incomes.filter((inc) => {
      if (billingFilter !== 'ALL' && inc.billing_type !== billingFilter) {
        return false;
      }
      if (q) {
        const text =
          `${inc.income_name} ${inc.received_from} ${inc.invoice_no} ${inc.notes}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [incomes, search, billingFilter]);

  const summary = useMemo(() => computeIncomeSummary(filtered), [filtered]);

  function handleExportCsv() {
    const escapeCell = (v: string | number) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      [
        'Date',
        'Income Name',
        'Billing Type',
        'Base Amount',
        'GST Rate (%)',
        'GST Amount',
        'Total Amount',
        'Mode',
        'Received From',
        'Invoice / Bill No',
        'Notes',
      ].join(','),
      ...filtered.map((inc) =>
        [
          escapeCell(inc.income_date),
          escapeCell(inc.income_name),
          escapeCell(INCOME_BILLING_META[inc.billing_type].label),
          escapeCell(inc.amount),
          escapeCell(inc.gst_rate),
          escapeCell(inc.gst_amount),
          escapeCell(inc.total_amount),
          escapeCell(inc.payment_mode),
          escapeCell(inc.received_from),
          escapeCell(inc.invoice_no),
          escapeCell(inc.notes),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'factory_income.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-slate-900 text-white p-4">
          <div className="text-[11px] font-semibold text-slate-400">
            {t('totalIncome')}
          </div>
          <div className="text-2xl font-bold mt-1">
            {formatINR(summary.totalAll)}
          </div>
          <div className="text-xs text-slate-300 mt-0.5">
            {summary.totalCount} {t('navIncomeShort')}
          </div>
        </div>

        <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4">
          <div className="text-[11px] font-semibold text-sky-800">
            {t('withGstBill')}
          </div>
          <div className="text-2xl font-bold text-sky-900 mt-1">
            {formatINR(summary.totalWithGst)}
          </div>
          <div className="text-xs text-sky-700 mt-0.5">
            GST: {formatINR(summary.totalGstCollected)}
          </div>
        </div>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <div className="text-[11px] font-semibold text-emerald-800">
            {t('withoutGstCash')}
          </div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">
            {formatINR(summary.totalWithoutGst)}
          </div>
          <div className="text-xs text-emerald-700 mt-0.5">
            {t('withoutGstCashLabel')}
          </div>
        </div>
      </div>

      {/* Search + Actions */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchIncomePlaceholder')}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>{t('csv')}</span>
          </button>

          <button
            type="button"
            onClick={onAddIncome}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>{t('addIncome')}</span>
          </button>
        </div>
      </div>

      {/* Billing Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'ALL', label: t('allIncome') },
            { id: 'WITH_GST', label: t('withGst') },
            { id: 'WITHOUT_GST', label: t('withoutGstCashLabel') },
          ] as const
        ).map((bf) => (
          <button
            key={bf.id}
            type="button"
            onClick={() => setBillingFilter(bf.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              billingFilter === bf.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {bf.label}
          </button>
        ))}
      </div>

      {/* Income List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          No income records found. Tap <strong>&ldquo;Add Income&rdquo;</strong>{' '}
          to record GST bills or Without GST cash sales.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((inc) => {
            const meta = INCOME_BILLING_META[inc.billing_type];
            return (
              <div
                key={inc.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900">
                      {inc.income_name}
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                    >
                      {inc.billing_type === 'WITH_GST'
                        ? `${getBillingTypeLabel(lang, 'WITH_GST')} (${inc.gst_rate}%)`
                        : getBillingTypeLabel(lang, 'WITHOUT_GST')}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {getPaymentModeLabel(lang, inc.payment_mode)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>{inc.income_date}</span>
                    {inc.received_from && <span>From: {inc.received_from}</span>}
                    {inc.invoice_no && <span>Bill: {inc.invoice_no}</span>}
                    {inc.notes && <span>{inc.notes}</span>}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="sm:text-right">
                    <div className="text-base font-bold text-emerald-700">
                      +{formatINR(inc.total_amount)}
                    </div>
                    {inc.billing_type === 'WITH_GST' && (
                      <div className="text-[11px] text-slate-500">
                        Base {formatINR(inc.amount)} + GST{' '}
                        {formatINR(inc.gst_amount)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditIncome(inc)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                      title="Edit income"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{t('edit')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete income "${inc.income_name}"?`
                          )
                        ) {
                          void onDeleteIncome(inc.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete income"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

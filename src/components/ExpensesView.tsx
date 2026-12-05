import { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import type { Expense, MaterialPaymentStatus } from '../types';
import {
  computeExpenseSummary,
  EXPENSE_CATEGORY_META,
  formatINR,
  MATERIAL_PAYMENT_META,
  roundCurrency,
} from '../lib/ledger';
import {
  getExpenseCategoryLabel,
  getPaymentModeLabel,
  getPaymentStatusLabel,
} from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface ExpensesViewProps {
  expenses: Expense[];
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

export function ExpensesView({
  expenses,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}: ExpensesViewProps) {
  const { lang, t } = useI18n();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | MaterialPaymentStatus
  >('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (statusFilter !== 'ALL' && exp.payment_status !== statusFilter) {
        return false;
      }
      if (q) {
        const text =
          `${exp.expense_name} ${exp.paid_to} ${exp.notes} ${EXPENSE_CATEGORY_META[exp.category].label}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [expenses, search, statusFilter]);

  const summary = useMemo(() => computeExpenseSummary(filtered), [filtered]);

  function handleExportCsv() {
    const escapeCell = (v: string | number) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      [
        'Date',
        'Expense Name',
        'Category',
        'Total Amount',
        'Status',
        'Paid Amount',
        'Pending Due',
        'Mode',
        'Paid To',
        'Notes',
      ].join(','),
      ...filtered.map((ex) =>
        [
          escapeCell(ex.expense_date),
          escapeCell(ex.expense_name),
          escapeCell(EXPENSE_CATEGORY_META[ex.category].label),
          escapeCell(ex.amount),
          escapeCell(MATERIAL_PAYMENT_META[ex.payment_status].label),
          escapeCell(ex.paid_amount),
          escapeCell(roundCurrency(Math.max(0, ex.amount - ex.paid_amount))),
          escapeCell(ex.payment_mode),
          escapeCell(ex.paid_to),
          escapeCell(ex.notes),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'factory_expenses.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-slate-900 text-white p-4">
          <div className="text-[11px] font-semibold text-slate-400">
            {t('totalExpenses')}
          </div>
          <div className="text-2xl font-bold mt-1">
            {formatINR(summary.totalAmount)}
          </div>
          <div className="text-xs text-slate-300 mt-0.5">
            {summary.totalCount} {t('navExpensesShort')}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('amountPaid')}
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {formatINR(summary.totalPaid)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{t('paidStatus')}</div>
        </div>

        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4">
          <div className="text-[11px] font-semibold text-rose-700">
            {t('pendingUnpaid')}
          </div>
          <div className="text-2xl font-bold text-rose-800 mt-1">
            {formatINR(summary.totalPending)}
          </div>
          <div className="text-xs text-rose-700 mt-0.5">
            {summary.unpaidOrPartialCount} {t('unpaidStatus')}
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
            placeholder={t('searchExpensesPlaceholder')}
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
            onClick={onAddExpense}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>{t('addExpense')}</span>
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'ALL', label: t('allExpenses') },
            { id: 'UNPAID', label: t('unpaidStatus') },
            { id: 'PARTIAL', label: t('partiallyPaidStatus') },
            { id: 'PAID', label: t('paidStatus') },
          ] as const
        ).map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStatusFilter(st.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              statusFilter === st.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Expenses List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          No expenses found. Tap <strong>&ldquo;Add Expense&rdquo;</strong> to
          record electricity bills, wages, oil, or packaging expenses.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((exp) => {
            const catMeta = EXPENSE_CATEGORY_META[exp.category];
            const payMeta = MATERIAL_PAYMENT_META[exp.payment_status];
            const pending = roundCurrency(
              Math.max(0, exp.amount - exp.paid_amount)
            );

            return (
              <div
                key={exp.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900">
                      {exp.expense_name}
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${catMeta.badgeClass}`}
                    >
                      {getExpenseCategoryLabel(lang, exp.category)}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${payMeta.badgeClass}`}
                    >
                      {getPaymentStatusLabel(lang, exp.payment_status)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>{exp.expense_date}</span>
                    <span>{getPaymentModeLabel(lang, exp.payment_mode)}</span>
                    {exp.paid_to && <span>{exp.paid_to}</span>}
                    {exp.notes && <span>{exp.notes}</span>}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="sm:text-right">
                    <div className="text-base font-bold text-slate-900">
                      {formatINR(exp.amount)}
                    </div>
                    <div className="text-xs space-x-2">
                      <span className="text-emerald-700 font-semibold">
                        {t('paidLabel')}: {formatINR(exp.paid_amount)}
                      </span>
                      {pending > 0 && (
                        <span className="text-rose-700 font-semibold">
                          {t('dueLabel')}: {formatINR(pending)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditExpense(exp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                      title="Edit or update payment"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{pending > 0 ? t('payEdit') : t('edit')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete expense "${exp.expense_name}"?`
                          )
                        ) {
                          void onDeleteExpense(exp.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete expense"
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

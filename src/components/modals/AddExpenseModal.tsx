import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  Expense,
  ExpenseCategory,
  MaterialPaymentStatus,
  PaymentMode,
} from '../../types';
import {
  formatINR,
  getTodayIsoDate,
  PAYMENT_MODES,
  resolveExpensePaidAmount,
  roundCurrency,
} from '../../lib/ledger';
import {
  getExpenseCategoryLabel,
  getPaymentModeLabel,
  getPaymentStatusLabel,
} from '../../lib/i18n';
import { useI18n } from '../../lib/LanguageContext';
import type { NewExpenseInput } from '../../lib/dataService';

interface AddExpenseModalProps {
  existingExpense?: Expense;
  onClose: () => void;
  onSubmit: (input: NewExpenseInput) => Promise<void>;
}

const EXPENSE_PRESETS: { name: string; category: ExpenseCategory }[] = [
  { name: 'Electricity Bill', category: 'ELECTRICITY' },
  { name: 'Worker Wages', category: 'LABOR' },
  { name: 'Oil & Grease', category: 'CONSUMABLES' },
  { name: 'Packaging / Bags', category: 'PACKAGING' },
  { name: 'Transport / Tempo', category: 'TRANSPORT' },
  { name: 'Factory Rent', category: 'RENT_OTHER' },
];

const CATEGORIES: ExpenseCategory[] = [
  'ELECTRICITY',
  'LABOR',
  'CONSUMABLES',
  'TRANSPORT',
  'PACKAGING',
  'RENT_OTHER',
];

const STATUS_BUTTONS: {
  value: MaterialPaymentStatus;
  label: string;
  activeClass: string;
}[] = [
  {
    value: 'PAID',
    label: 'Paid',
    activeClass: 'bg-emerald-600 text-white border-emerald-600',
  },
  {
    value: 'PARTIAL',
    label: 'Partially Paid',
    activeClass: 'bg-amber-500 text-slate-950 border-amber-500',
  },
  {
    value: 'UNPAID',
    label: 'Unpaid',
    activeClass: 'bg-rose-600 text-white border-rose-600',
  },
];

export function AddExpenseModal({
  existingExpense,
  onClose,
  onSubmit,
}: AddExpenseModalProps) {
  const { lang, t } = useI18n();
  const [expenseName, setExpenseName] = useState(
    existingExpense?.expense_name ?? ''
  );
  const [category, setCategory] = useState<ExpenseCategory>(
    existingExpense?.category ?? 'ELECTRICITY'
  );
  const [amount, setAmount] = useState(
    existingExpense ? String(existingExpense.amount) : ''
  );
  const [paymentStatus, setPaymentStatus] = useState<MaterialPaymentStatus>(
    existingExpense?.payment_status ?? 'PAID'
  );
  const [partialPaidAmount, setPartialPaidAmount] = useState(
    existingExpense && existingExpense.payment_status === 'PARTIAL'
      ? String(existingExpense.paid_amount)
      : ''
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(
    existingExpense?.payment_mode ?? 'CASH'
  );
  const [paidTo, setPaidTo] = useState(existingExpense?.paid_to ?? '');
  const [expenseDate, setExpenseDate] = useState(
    existingExpense?.expense_date ?? getTodayIsoDate()
  );
  const [notes, setNotes] = useState(existingExpense?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numericAmount = Number(amount) || 0;
  const numericPartialPaid = Number(partialPaidAmount) || 0;
  const effectivePaid = resolveExpensePaidAmount(
    paymentStatus,
    numericAmount,
    numericPartialPaid
  );
  const remainingDue = roundCurrency(
    Math.max(0, numericAmount - effectivePaid)
  );

  function handleStatusSelect(next: MaterialPaymentStatus) {
    setPaymentStatus(next);
    if (next === 'UNPAID') {
      setPaymentMode('CREDIT');
    } else if (paymentMode === 'CREDIT') {
      setPaymentMode('CASH');
    }
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!expenseName.trim()) {
      setError('Expense name is required.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid expense amount greater than 0.');
      return;
    }
    if (paymentStatus === 'PARTIAL') {
      if (
        !Number.isFinite(numericPartialPaid) ||
        numericPartialPaid <= 0 ||
        numericPartialPaid >= numericAmount
      ) {
        setError(
          'For Partially Paid, enter an amount paid greater than 0 and less than total amount.'
        );
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        expense_name: expenseName.trim(),
        category,
        amount: numericAmount,
        payment_status: paymentStatus,
        paid_amount: effectivePaid,
        payment_mode: paymentMode,
        paid_to: paidTo.trim(),
        notes: notes.trim(),
        expense_date: expenseDate,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between z-10">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {existingExpense ? t('modalEditExpense') : t('modalAddExpense')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
          {/* Expense Name + Quick Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Expense Name *
            </label>
            <input
              type="text"
              required
              value={expenseName}
              onChange={(e) => setExpenseName(e.target.value)}
              placeholder="e.g. Factory Electricity Bill"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            {!existingExpense && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {EXPENSE_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setExpenseName(p.name);
                      setCategory(p.category);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                      expenseName === p.name
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Total Amount (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 28500"
                className="w-full px-3 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {getExpenseCategoryLabel(lang, c)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Paid / Unpaid / Partially Paid */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Payment Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_BUTTONS.map((btn) => (
                <button
                  key={btn.value}
                  type="button"
                  onClick={() => handleStatusSelect(btn.value)}
                  className={`py-2 px-2 rounded-xl border text-xs font-semibold transition ${
                    paymentStatus === btn.value
                      ? btn.activeClass
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {getPaymentStatusLabel(lang, btn.value)}
                </button>
              ))}
            </div>

            {paymentStatus === 'PARTIAL' && (
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-700">
                    Amount Paid (₹) *
                  </label>
                  <span className="font-bold text-rose-700">
                    Remaining Due: {formatINR(remainingDue)}
                  </span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={partialPaidAmount}
                  onChange={(e) => setPartialPaidAmount(e.target.value)}
                  placeholder="Enter amount already paid"
                  className="w-full px-3 py-2 text-sm font-semibold bg-white border border-amber-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            )}

            {paymentStatus !== 'PARTIAL' && numericAmount > 0 && (
              <div className="flex justify-between text-xs text-slate-600 pt-1">
                <span>
                  Paid: <strong className="text-emerald-700">{formatINR(effectivePaid)}</strong>
                </span>
                <span>
                  Due: <strong className="text-rose-700">{formatINR(remainingDue)}</strong>
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Payment Mode
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setPaymentMode(m.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    paymentMode === m.value
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {getPaymentModeLabel(lang, m.value)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Paid To / Vendor (Optional)
              </label>
              <input
                type="text"
                value={paidTo}
                onChange={(e) => setPaidTo(e.target.value)}
                placeholder="e.g. PGVCL / Shree Packaging"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Expense Date
              </label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bill #Nov-2026"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-sm font-semibold text-white"
            >
              {saving
                ? t('saving')
                : existingExpense
                  ? t('update')
                  : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

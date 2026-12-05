import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Income, IncomeBillingType, PaymentMode } from '../../types';
import {
  computeIncomeTotals,
  formatINR,
  getTodayIsoDate,
  PAYMENT_MODES,
} from '../../lib/ledger';
import { getBillingTypeLabel, getPaymentModeLabel } from '../../lib/i18n';
import { useI18n } from '../../lib/LanguageContext';
import type { NewIncomeInput } from '../../lib/dataService';

interface AddIncomeModalProps {
  existingIncome?: Income;
  onClose: () => void;
  onSubmit: (input: NewIncomeInput) => Promise<void>;
}

const INCOME_PRESETS = [
  'Nail Sales — Wholesale',
  'Counter Nail Sale',
  'Wire Scrap Sale',
  'Job Work / Wire Drawing',
  'Other Income',
];

const GST_RATES = [5, 12, 18, 28];

export function AddIncomeModal({
  existingIncome,
  onClose,
  onSubmit,
}: AddIncomeModalProps) {
  const { lang, t } = useI18n();
  const [incomeName, setIncomeName] = useState(
    existingIncome?.income_name ?? ''
  );
  const [amount, setAmount] = useState(
    existingIncome ? String(existingIncome.amount) : ''
  );
  const [billingType, setBillingType] = useState<IncomeBillingType>(
    existingIncome?.billing_type ?? 'WITHOUT_GST'
  );
  const [gstRate, setGstRate] = useState(
    existingIncome ? String(existingIncome.gst_rate || 18) : '18'
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(
    existingIncome?.payment_mode ?? 'CASH'
  );
  const [receivedFrom, setReceivedFrom] = useState(
    existingIncome?.received_from ?? ''
  );
  const [invoiceNo, setInvoiceNo] = useState(existingIncome?.invoice_no ?? '');
  const [incomeDate, setIncomeDate] = useState(
    existingIncome?.income_date ?? getTodayIsoDate()
  );
  const [notes, setNotes] = useState(existingIncome?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numericAmount = Number(amount) || 0;
  const numericGstRate = Number(gstRate) || 0;
  const totals = computeIncomeTotals(billingType, numericAmount, numericGstRate);

  function handleBillingSelect(nextType: IncomeBillingType) {
    setBillingType(nextType);
    if (nextType === 'WITHOUT_GST') {
      setPaymentMode('CASH');
    } else if (paymentMode === 'CASH') {
      setPaymentMode('BANK');
    }
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!incomeName.trim()) {
      setError('Income name is required.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (billingType === 'WITH_GST' && numericGstRate < 0) {
      setError('GST rate cannot be negative.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        income_name: incomeName.trim(),
        amount: numericAmount,
        billing_type: billingType,
        gst_rate: billingType === 'WITH_GST' ? numericGstRate : 0,
        payment_mode: paymentMode,
        received_from: receivedFrom.trim(),
        invoice_no: invoiceNo.trim(),
        notes: notes.trim(),
        income_date: incomeDate,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save income');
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
              {existingIncome ? t('modalEditIncome') : t('modalAddIncome')}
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
          {/* Income Name + Quick Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Income Name *
            </label>
            <input
              type="text"
              required
              value={incomeName}
              onChange={(e) => setIncomeName(e.target.value)}
              placeholder="e.g. Nail Sales — Wholesale"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            {!existingIncome && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {INCOME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setIncomeName(preset)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                      incomeName === preset
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* With GST / Without GST (Cash) */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Billing Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['WITH_GST', 'WITHOUT_GST'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleBillingSelect(type)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${
                    billingType === type
                      ? type === 'WITH_GST'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {getBillingTypeLabel(lang, type)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {billingType === 'WITH_GST' ? 'Base Amount (₹) *' : 'Cash Amount (₹) *'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full px-3 py-2 text-sm font-semibold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {billingType === 'WITH_GST' && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    GST Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={gstRate}
                    onChange={(e) => setGstRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-semibold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              )}
            </div>

            {billingType === 'WITH_GST' && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {GST_RATES.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setGstRate(String(rate))}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                        Number(gstRate) === rate
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {rate}% GST
                    </button>
                  ))}
                </div>

                {numericAmount > 0 && (
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200">
                    <span className="text-slate-600">
                      GST ({totals.gst_rate}%):{' '}
                      <strong className="text-sky-700">
                        {formatINR(totals.gst_amount)}
                      </strong>
                    </span>
                    <span className="text-slate-700 font-bold">
                      Total Bill: {formatINR(totals.total_amount)}
                    </span>
                  </div>
                )}
              </>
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Received From
              </label>
              <input
                type="text"
                value={receivedFrom}
                onChange={(e) => setReceivedFrom(e.target.value)}
                placeholder="Buyer name"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Bill / Cash No.
              </label>
              <input
                type="text"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                placeholder="e.g. GST-104"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={incomeDate}
                onChange={(e) => setIncomeDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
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
              placeholder='e.g. 2.5" wire nails 600 kg'
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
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
              {saving ? t('saving') : existingIncome ? t('update') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  Client,
  ClientPayment,
  IncomeBillingType,
  PaymentMode,
} from '../../types';
import {
  getTodayIsoDate,
  PAYMENT_MODES,
} from '../../lib/ledger';
import { getBillingTypeLabel, getPaymentModeLabel } from '../../lib/i18n';
import { useI18n } from '../../lib/LanguageContext';
import type { NewClientPaymentInput } from '../../lib/dataService';

interface AddClientPaymentModalProps {
  client: Client;
  existingPayment?: ClientPayment;
  onClose: () => void;
  onSubmit: (input: NewClientPaymentInput) => Promise<void>;
}

const CLIENT_PAYMENT_MODES = PAYMENT_MODES.filter((m) => m.value !== 'CREDIT');

export function AddClientPaymentModal({
  client,
  existingPayment,
  onClose,
  onSubmit,
}: AddClientPaymentModalProps) {
  const { lang, t } = useI18n();
  const [amount, setAmount] = useState(
    existingPayment ? String(existingPayment.amount) : ''
  );
  const [billingType, setBillingType] = useState<IncomeBillingType>(
    existingPayment?.billing_type ?? 'WITHOUT_GST'
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(
    existingPayment?.payment_mode ?? 'CASH'
  );
  const [referenceNo, setReferenceNo] = useState(
    existingPayment?.reference_no ?? ''
  );
  const [paymentDate, setPaymentDate] = useState(
    existingPayment?.payment_date ?? getTodayIsoDate()
  );
  const [notes, setNotes] = useState(existingPayment?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleBillingChange(next: IncomeBillingType) {
    setBillingType(next);
    if (next === 'WITHOUT_GST') {
      setPaymentMode('CASH');
    } else if (paymentMode === 'CASH') {
      setPaymentMode('BANK');
    }
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid received amount greater than 0.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        client_id: client.id,
        amount: numericAmount,
        billing_type: billingType,
        payment_mode: paymentMode,
        reference_no: referenceNo.trim(),
        payment_date: paymentDate,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save client payment'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {existingPayment
                ? t('modalEditClientPayment')
                : t('modalReceiveClientPayment')}
            </h3>
            <p className="text-xs text-slate-500">
              {client.client_name}
            </p>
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
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Payment Type (GST / Cash)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['WITH_GST', 'WITHOUT_GST'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleBillingChange(type)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${
                    billingType === type
                      ? type === 'WITH_GST'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {getBillingTypeLabel(lang, type)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Amount Received (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 25000"
                className="w-full px-3 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Payment Date
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              {t('paymentMode')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CLIENT_PAYMENT_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setPaymentMode(m.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    paymentMode === m.value
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {getPaymentModeLabel(lang, m.value)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Reference / Receipt No.
            </label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. NEFT-8821 or Cash Receipt #12"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Against GST Bill #104"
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
              {saving
                ? t('saving')
                : existingPayment
                  ? t('update')
                  : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Client, ClientDispatch, IncomeBillingType } from '../../types';
import {
  computeIncomeTotals,
  formatINR,
  getTodayIsoDate,
  roundCurrency,
} from '../../lib/ledger';
import { getBillingTypeLabel } from '../../lib/i18n';
import { useI18n } from '../../lib/LanguageContext';
import type { NewClientDispatchInput } from '../../lib/dataService';

interface AddClientDispatchModalProps {
  client: Client;
  existingDispatch?: ClientDispatch;
  onClose: () => void;
  onSubmit: (input: NewClientDispatchInput) => Promise<void>;
}

const MATERIAL_PRESETS = [
  '2" Wire Nails (Box)',
  '2.5" Wire Nails (Box)',
  '3" Wire Nails (Box)',
  '4" Wire Nails (Box)',
  'Mixed Nail Boxes',
];

const GST_RATES = [5, 12, 18, 28];

export function AddClientDispatchModal({
  client,
  existingDispatch,
  onClose,
  onSubmit,
}: AddClientDispatchModalProps) {
  const { lang, t } = useI18n();
  const [materialDescription, setMaterialDescription] = useState(
    existingDispatch?.material_description ?? '2.5" Wire Nails (Box)'
  );
  const [boxCount, setBoxCount] = useState(
    existingDispatch ? String(existingDispatch.box_count) : ''
  );
  const [boxPrice, setBoxPrice] = useState(
    existingDispatch
      ? String(existingDispatch.box_price)
      : String(client.default_box_price || '')
  );
  const [billingType, setBillingType] = useState<IncomeBillingType>(
    existingDispatch?.billing_type ?? 'WITHOUT_GST'
  );
  const [gstRate, setGstRate] = useState(
    existingDispatch ? String(existingDispatch.gst_rate || 18) : '18'
  );
  const [dispatchDate, setDispatchDate] = useState(
    existingDispatch?.dispatch_date ?? getTodayIsoDate()
  );
  const [notes, setNotes] = useState(existingDispatch?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numericBoxes = Number(boxCount) || 0;
  const numericPrice = Number(boxPrice) || 0;
  const baseTotal = roundCurrency(numericBoxes * numericPrice);
  const totals = computeIncomeTotals(
    billingType,
    baseTotal,
    Number(gstRate) || 0
  );

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!materialDescription.trim()) {
      setError('Material description is required.');
      return;
    }
    if (!Number.isFinite(numericBoxes) || numericBoxes <= 0) {
      setError('Enter box count greater than 0.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('Box price cannot be negative.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        client_id: client.id,
        material_description: materialDescription.trim(),
        box_count: numericBoxes,
        box_price: numericPrice,
        billing_type: billingType,
        gst_rate: billingType === 'WITH_GST' ? Number(gstRate) || 0 : 0,
        dispatch_date: dispatchDate,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save box dispatch'
      );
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
              {existingDispatch ? t('modalEditBoxes') : t('modalSendBoxes')}
            </h3>
            <p className="text-xs text-slate-500">{client.client_name}</p>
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
              Material / Nail Size *
            </label>
            <input
              type="text"
              required
              value={materialDescription}
              onChange={(e) => setMaterialDescription(e.target.value)}
              placeholder='e.g. 2.5" Wire Nails (25kg Box)'
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            {!existingDispatch && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {MATERIAL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMaterialDescription(preset)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                      materialDescription === preset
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Box Count *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={boxCount}
                onChange={(e) => setBoxCount(e.target.value)}
                placeholder="e.g. 20"
                className="w-full px-3 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Price Per Box (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={boxPrice}
                onChange={(e) => setBoxPrice(e.target.value)}
                placeholder="e.g. 1650"
                className="w-full px-3 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Bill Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['WITH_GST', 'WITHOUT_GST'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setBillingType(type)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                    billingType === type
                      ? type === 'WITH_GST'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {getBillingTypeLabel(lang, type)}
                </button>
              ))}
            </div>

            {billingType === 'WITH_GST' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-600">
                    GST %:
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={gstRate}
                    onChange={(e) => setGstRate(e.target.value)}
                    className="w-20 px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
                  />
                  <div className="flex gap-1">
                    {GST_RATES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setGstRate(String(r))}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border ${
                          Number(gstRate) === r
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {r}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
              <span className="text-slate-600">
                Subtotal: <strong>{formatINR(baseTotal)}</strong>
                {billingType === 'WITH_GST' &&
                  ` + GST ${formatINR(totals.gst_amount)}`}
              </span>
              <span className="text-sm font-bold text-slate-900">
                Total: {formatINR(totals.total_amount)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Dispatch Date
              </label>
              <input
                type="date"
                required
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Bill / Tempo Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Bill #108, Tempo GJ-03"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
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
                : existingDispatch
                  ? t('update')
                  : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { EntryType, LedgerEntry, Party, PaymentMode } from '../../types';
import {
  ENTRY_TYPE_META,
  getTodayIsoDate,
  PAYMENT_MODES,
} from '../../lib/ledger';
import {
  getEntryTypeLabel,
  getPartyTypeLabel,
  getPaymentModeLabel,
} from '../../lib/i18n';
import { useI18n } from '../../lib/LanguageContext';
import type { NewLedgerEntryInput } from '../../lib/dataService';

interface AddEntryModalProps {
  parties: Party[];
  existingEntry?: LedgerEntry;
  initialPartyId?: string;
  initialEntryType?: EntryType;
  onClose: () => void;
  onSubmit: (input: NewLedgerEntryInput) => Promise<void>;
}

const ENTRY_TYPES: EntryType[] = [
  'SALE_CREDIT',
  'PAYMENT_IN',
  'PURCHASE_CREDIT',
  'PAYMENT_OUT',
];

export function AddEntryModal({
  parties,
  existingEntry,
  initialPartyId,
  initialEntryType,
  onClose,
  onSubmit,
}: AddEntryModalProps) {
  const { lang, t } = useI18n();
  const [partyId, setPartyId] = useState(
    existingEntry?.party_id ?? initialPartyId ?? parties[0]?.id ?? ''
  );
  const [entryType, setEntryType] = useState<EntryType>(
    existingEntry?.entry_type ?? initialEntryType ?? 'SALE_CREDIT'
  );
  const [amount, setAmount] = useState(
    existingEntry ? String(existingEntry.amount) : ''
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(
    existingEntry?.payment_mode ??
      (initialEntryType === 'PAYMENT_IN' || initialEntryType === 'PAYMENT_OUT'
        ? 'UPI'
        : 'CREDIT')
  );
  const [itemSummary, setItemSummary] = useState(
    existingEntry?.item_summary ?? ''
  );
  const [notes, setNotes] = useState(existingEntry?.notes ?? '');
  const [entryDate, setEntryDate] = useState(
    existingEntry?.entry_date ?? getTodayIsoDate()
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSelectType(nextType: EntryType) {
    setEntryType(nextType);
    if (nextType === 'SALE_CREDIT' || nextType === 'PURCHASE_CREDIT') {
      setPaymentMode('CREDIT');
    } else if (paymentMode === 'CREDIT') {
      setPaymentMode('CASH');
    }
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!partyId) {
      setError('Please select a person / party.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        party_id: partyId,
        entry_type: entryType,
        amount: numericAmount,
        payment_mode: paymentMode,
        item_summary: itemSummary.trim(),
        notes: notes.trim(),
        entry_date: entryDate,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  }

  const activeMeta = ENTRY_TYPE_META[entryType];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {existingEntry ? t('modalEditEntry') : t('modalNewEntry')}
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
          {parties.length === 0 ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-800">
              You haven&apos;t added any party (buyer/supplier/worker) yet. Add a
              party first from the <strong>Parties</strong> tab.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Person / Party
                </label>
                <select
                  value={partyId}
                  onChange={(e) => setPartyId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({getPartyTypeLabel(lang, p.party_type)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Entry Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ENTRY_TYPES.map((type) => {
                    const selected = entryType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleSelectType(type)}
                        className={`text-left p-2.5 rounded-xl border text-xs transition ${
                          selected
                            ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="font-semibold">
                          {getEntryTypeLabel(lang, type)}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  {activeMeta.helperText}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    {t('amountInr')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 15000"
                    className="w-full px-3 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    {t('dateLabel')}
                  </label>
                  <input
                    type="date"
                    required
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {t('paymentMode')}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PAYMENT_MODES.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setPaymentMode(m.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        paymentMode === m.value
                          ? 'bg-amber-500 text-slate-950 border-amber-500'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {getPaymentModeLabel(lang, m.value)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Item / Nail Details (Optional)
                </label>
                <input
                  type="text"
                  value={itemSummary}
                  onChange={(e) => setItemSummary(e.target.value)}
                  placeholder='e.g. 2.5" Wire Nails - 300 kg @ ₹82/kg'
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Notes / Bill No. (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Bill #108, dispatched by tempo"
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
                    : existingEntry
                      ? t('update')
                      : t('save')}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

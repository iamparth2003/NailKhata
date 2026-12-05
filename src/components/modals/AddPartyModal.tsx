import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Party, PartyType } from '../../types';
import { getPartyTypeLabel } from '../../lib/i18n';
import { useI18n } from '../../lib/LanguageContext';
import type { NewPartyInput } from '../../lib/dataService';

interface AddPartyModalProps {
  existingParty?: Party;
  onClose: () => void;
  onSubmit: (input: NewPartyInput) => Promise<void>;
}

const PARTY_TYPES: PartyType[] = ['BUYER', 'SUPPLIER', 'WORKER', 'VENDOR'];

export function AddPartyModal({
  existingParty,
  onClose,
  onSubmit,
}: AddPartyModalProps) {
  const { lang, t } = useI18n();
  const [name, setName] = useState(existingParty?.name ?? '');
  const [phone, setPhone] = useState(existingParty?.phone ?? '');
  const [partyType, setPartyType] = useState<PartyType>(
    existingParty?.party_type ?? 'BUYER'
  );
  const [cityOrAddress, setCityOrAddress] = useState(
    existingParty?.city_or_address ?? ''
  );
  const [gstOrNote, setGstOrNote] = useState(existingParty?.gst_or_note ?? '');
  const [openingDirection, setOpeningDirection] = useState<'RECEIVE' | 'PAY'>(
    existingParty && existingParty.opening_balance < 0 ? 'PAY' : 'RECEIVE'
  );
  const [openingAmount, setOpeningAmount] = useState(
    existingParty && existingParty.opening_balance !== 0
      ? String(Math.abs(existingParty.opening_balance))
      : ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Party name is required.');
      return;
    }

    const numericOpening = openingAmount ? Number(openingAmount) : 0;
    if (!Number.isFinite(numericOpening) || numericOpening < 0) {
      setError('Opening balance must be 0 or greater.');
      return;
    }

    const signedOpening =
      numericOpening === 0
        ? 0
        : openingDirection === 'RECEIVE'
          ? numericOpening
          : -numericOpening;

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        party_type: partyType,
        city_or_address: cityOrAddress.trim(),
        gst_or_note: gstOrNote.trim(),
        opening_balance: signedOpening,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save party');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {existingParty ? t('modalEditParty') : t('modalAddParty')}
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
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Person / Business Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Patel Hardware & Traders"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Category
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PARTY_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPartyType(type)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                    partyType === type
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {getPartyTypeLabel(lang, type)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Mobile / WhatsApp Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9825011223"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                City / Market Area
              </label>
              <input
                type="text"
                value={cityOrAddress}
                onChange={(e) => setCityOrAddress(e.target.value)}
                placeholder="e.g. Rajkot GIDC"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
            <label className="block text-xs font-semibold text-slate-700">
              Opening Balance (Previous pending amount, if any)
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOpeningDirection('RECEIVE')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  openingDirection === 'RECEIVE'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {t('toReceive')}
              </button>
              <button
                type="button"
                onClick={() => setOpeningDirection('PAY')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  openingDirection === 'PAY'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {t('toGive')}
              </button>
            </div>
            <input
              type="number"
              step="0.01"
              min="0"
              value={openingAmount}
              onChange={(e) => setOpeningAmount(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Note / GST / Terms
            </label>
            <input
              type="text"
              value={gstOrNote}
              onChange={(e) => setGstOrNote(e.target.value)}
              placeholder="e.g. 15-day credit or 10 SWG wire supplier"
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
              {saving ? t('saving') : existingParty ? t('update') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

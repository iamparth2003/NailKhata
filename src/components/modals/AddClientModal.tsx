import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Client } from '../../types';
import { useI18n } from '../../lib/LanguageContext';
import type { NewClientInput } from '../../lib/dataService';

interface AddClientModalProps {
  existingClient?: Client;
  onClose: () => void;
  onSubmit: (input: NewClientInput) => Promise<void>;
}

export function AddClientModal({
  existingClient,
  onClose,
  onSubmit,
}: AddClientModalProps) {
  const { t } = useI18n();
  const [clientName, setClientName] = useState(
    existingClient?.client_name ?? ''
  );
  const [phone, setPhone] = useState(existingClient?.phone ?? '');
  const [city, setCity] = useState(existingClient?.city ?? '');
  const [defaultBoxPrice, setDefaultBoxPrice] = useState(
    existingClient ? String(existingClient.default_box_price) : ''
  );
  const [notes, setNotes] = useState(existingClient?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!clientName.trim()) {
      setError('Client name is required.');
      return;
    }
    const price = defaultBoxPrice ? Number(defaultBoxPrice) : 0;
    if (!Number.isFinite(price) || price < 0) {
      setError('Box price must be 0 or greater.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        client_name: clientName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        default_box_price: price,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save client');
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
              {existingClient ? t('modalEditClient') : t('modalAddClient')}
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
              Client Name *
            </label>
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Patel Hardware & Traders"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5">
            <label className="block text-xs font-bold text-amber-950">
              Default Box Price for This Client (₹ / Box) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={defaultBoxPrice}
              onChange={(e) => setDefaultBoxPrice(e.target.value)}
              placeholder="e.g. 1650"
              className="w-full px-3 py-2.5 text-sm font-bold bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <p className="text-[11px] text-amber-800">
              You can update this box price anytime as wire rates change; new
              box dispatches for this client will auto-fill this rate.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Phone / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9825011223"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                City / Market
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Rajkot GIDC"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Notes / Packing Info
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. 25 kg box packing"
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
              {saving ? t('saving') : existingClient ? t('update') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

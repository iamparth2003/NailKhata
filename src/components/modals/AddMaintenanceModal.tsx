import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Asset, MaintenanceLog } from '../../types';
import { getTodayIsoDate } from '../../lib/ledger';
import { useI18n } from '../../lib/LanguageContext';
import type { NewMaintenanceLogInput } from '../../lib/dataService';

interface AddMaintenanceModalProps {
  asset: Asset;
  existingLog?: MaintenanceLog;
  onClose: () => void;
  onSubmit: (input: NewMaintenanceLogInput) => Promise<void>;
}

export function AddMaintenanceModal({
  asset,
  existingLog,
  onClose,
  onSubmit,
}: AddMaintenanceModalProps) {
  const { t } = useI18n();
  const [description, setDescription] = useState(
    existingLog?.description ?? ''
  );
  const [cost, setCost] = useState(
    existingLog ? String(existingLog.cost) : ''
  );
  const [serviceDate, setServiceDate] = useState(
    existingLog?.service_date ?? getTodayIsoDate()
  );
  const [performedBy, setPerformedBy] = useState(
    existingLog?.performed_by ?? ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!description.trim()) {
      setError('Describe the repair or maintenance work.');
      return;
    }
    const numericCost = cost ? Number(cost) : 0;
    if (!Number.isFinite(numericCost) || numericCost < 0) {
      setError('Enter a valid cost (0 or more).');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        asset_id: asset.id,
        description: description.trim(),
        cost: numericCost,
        service_date: serviceDate,
        performed_by: performedBy.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to log maintenance'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {existingLog ? t('modalEditRepair') : t('modalLogRepair')}
            </h3>
            <p className="text-xs text-slate-500">{asset.name}</p>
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
              Work / Parts Replaced *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Cutter die replaced + bearing greased"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Cost (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="e.g. 2500"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Service Date
              </label>
              <input
                type="date"
                required
                value={serviceDate}
                onChange={(e) => setServiceDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Mechanic / Technician
            </label>
            <input
              type="text"
              value={performedBy}
              onChange={(e) => setPerformedBy(e.target.value)}
              placeholder="e.g. Vishwakarma Engineering"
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
              {saving ? t('saving') : existingLog ? t('update') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

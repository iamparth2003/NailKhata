import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Asset, AssetCategory, AssetStatus } from '../../types';
import {
  getTodayIsoDate,
} from '../../lib/ledger';
import { getAssetCategoryLabel, getAssetStatusLabel } from '../../lib/i18n';
import { useI18n } from '../../lib/LanguageContext';
import type { NewAssetInput } from '../../lib/dataService';

interface AddAssetModalProps {
  existingAsset?: Asset;
  onClose: () => void;
  onSubmit: (input: NewAssetInput) => Promise<void>;
}

const CATEGORIES: AssetCategory[] = [
  'NAIL_MACHINE',
  'WIRE_DRAWING',
  'POLISHING',
  'TOOL_DIE',
  'VEHICLE',
  'WEIGHING_OTHER',
];

const STATUSES: AssetStatus[] = ['ACTIVE', 'MAINTENANCE', 'IDLE', 'RETIRED'];

export function AddAssetModal({
  existingAsset,
  onClose,
  onSubmit,
}: AddAssetModalProps) {
  const { lang, t } = useI18n();
  const [name, setName] = useState(existingAsset?.name ?? '');
  const [category, setCategory] = useState<AssetCategory>(
    existingAsset?.category ?? 'NAIL_MACHINE'
  );
  const [machineCode, setMachineCode] = useState(
    existingAsset?.machine_code ?? ''
  );
  const [purchaseDate, setPurchaseDate] = useState(
    existingAsset?.purchase_date || getTodayIsoDate()
  );
  const [purchaseCost, setPurchaseCost] = useState(
    existingAsset && existingAsset.purchase_cost > 0
      ? String(existingAsset.purchase_cost)
      : ''
  );
  const [currentValue, setCurrentValue] = useState(
    existingAsset && existingAsset.current_value > 0
      ? String(existingAsset.current_value)
      : ''
  );
  const [status, setStatus] = useState<AssetStatus>(
    existingAsset?.status ?? 'ACTIVE'
  );
  const [assignedOperator, setAssignedOperator] = useState(
    existingAsset?.assigned_operator ?? ''
  );
  const [notes, setNotes] = useState(existingAsset?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Asset / machine name is required.');
      return;
    }

    const pCost = purchaseCost ? Number(purchaseCost) : 0;
    const cVal = currentValue ? Number(currentValue) : pCost;
    if (pCost < 0 || cVal < 0) {
      setError('Asset values cannot be negative.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        category,
        machine_code: machineCode.trim(),
        purchase_date: purchaseDate,
        purchase_cost: pCost,
        current_value: cVal,
        status,
        assigned_operator: assignedOperator.trim(),
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save asset');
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
              {existingAsset ? t('modalEditAsset') : t('modalAddAsset')}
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
              Machine / Asset Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. High-Speed Nail Machine #3"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AssetCategory)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {getAssetCategoryLabel(lang, cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AssetStatus)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {getAssetStatusLabel(lang, st)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Machine ID / Size Range
              </label>
              <input
                type="text"
                value={machineCode}
                onChange={(e) => setMachineCode(e.target.value)}
                placeholder='e.g. NM-03 (1"-2.5")'
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Purchase Date
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Purchase Cost (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={purchaseCost}
                onChange={(e) => setPurchaseCost(e.target.value)}
                placeholder="e.g. 350000"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Current Value (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                placeholder="Same as cost if new"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Assigned Operator / Location
            </label>
            <input
              type="text"
              value={assignedOperator}
              onChange={(e) => setAssignedOperator(e.target.value)}
              placeholder="e.g. Ramesh Kumar"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Purchased from Rajkot Machinery"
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
              {saving ? t('saving') : existingAsset ? t('update') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

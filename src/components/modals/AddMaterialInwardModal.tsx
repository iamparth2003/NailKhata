import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { MaterialInward, Party, PaymentMode } from '../../types';
import {
  formatINR,
  getTodayIsoDate,
  PAYMENT_MODES,
  roundCurrency,
} from '../../lib/ledger';
import { getPaymentModeLabel } from '../../lib/i18n';
import { useI18n } from '../../lib/LanguageContext';
import type { NewMaterialInwardInput } from '../../lib/dataService';

interface AddMaterialInwardModalProps {
  parties: Party[];
  existingInward?: MaterialInward;
  onClose: () => void;
  onSubmit: (input: NewMaterialInwardInput) => Promise<void>;
}

const MATERIAL_PRESETS = [
  'MS Wire Coil',
  'HB Wire Coil',
  'GI Wire',
  'Polishing Sawdust',
  'Packaging Bags',
];

const GAUGE_PRESETS = ['8 SWG', '10 SWG', '12 SWG', '14 SWG', '16 SWG', 'N/A'];

export function AddMaterialInwardModal({
  parties,
  existingInward,
  onClose,
  onSubmit,
}: AddMaterialInwardModalProps) {
  const { lang, t } = useI18n();
  const suppliers = parties.filter(
    (p) => p.party_type === 'SUPPLIER' || p.party_type === 'VENDOR'
  );

  const [selectedPartyId, setSelectedPartyId] = useState<string>(
    existingInward?.party_id ?? ''
  );
  const [materialName, setMaterialName] = useState(
    existingInward?.material_name ?? 'MS Wire Coil'
  );
  const [weightKg, setWeightKg] = useState(
    existingInward ? String(existingInward.weight_kg) : ''
  );
  const [gauge, setGauge] = useState(existingInward?.gauge ?? '10 SWG');
  const [coilOrBagCount, setCoilOrBagCount] = useState(
    existingInward && existingInward.coil_or_bag_count > 0
      ? String(existingInward.coil_or_bag_count)
      : ''
  );
  const [dealerName, setDealerName] = useState(
    existingInward?.dealer_name ?? ''
  );
  const [dealerContact, setDealerContact] = useState(
    existingInward?.dealer_contact ?? ''
  );
  const [sourceLocation, setSourceLocation] = useState(
    existingInward?.source_location ?? ''
  );
  const [ratePerKg, setRatePerKg] = useState(
    existingInward && existingInward.rate_per_kg > 0
      ? String(existingInward.rate_per_kg)
      : ''
  );
  const [totalAmountOverride, setTotalAmountOverride] = useState(
    existingInward ? String(existingInward.total_amount) : ''
  );
  const [paidAmount, setPaidAmount] = useState(
    existingInward ? String(existingInward.paid_amount) : '0'
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(
    existingInward?.payment_mode ?? 'CREDIT'
  );
  const [challanOrVehicle, setChallanOrVehicle] = useState(
    existingInward?.challan_or_vehicle ?? ''
  );
  const [notes, setNotes] = useState(existingInward?.notes ?? '');
  const [inwardDate, setInwardDate] = useState(
    existingInward?.inward_date ?? getTodayIsoDate()
  );
  const [syncToLedger, setSyncToLedger] = useState(!existingInward);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numericWeight = Number(weightKg) || 0;
  const numericRate = Number(ratePerKg) || 0;
  const computedTotal =
    totalAmountOverride !== ''
      ? Number(totalAmountOverride) || 0
      : roundCurrency(numericWeight * numericRate);
  const numericPaid = Number(paidAmount) || 0;
  const pendingAmount = roundCurrency(Math.max(0, computedTotal - numericPaid));

  function handleSupplierPick(partyId: string) {
    setSelectedPartyId(partyId);
    const found = parties.find((p) => p.id === partyId);
    if (found) {
      setDealerName(found.name);
      setDealerContact(found.phone);
      setSourceLocation(found.city_or_address);
    }
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!materialName.trim()) {
      setError('Material name is required.');
      return;
    }
    if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
      setError('Enter a valid weight in kg greater than 0.');
      return;
    }
    if (!dealerName.trim()) {
      setError('Dealer / supplier name (where it comes from) is required.');
      return;
    }
    if (computedTotal < 0 || numericPaid < 0) {
      setError('Amounts cannot be negative.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        party_id: selectedPartyId || null,
        material_name: materialName.trim(),
        weight_kg: numericWeight,
        gauge: gauge.trim(),
        coil_or_bag_count: Number(coilOrBagCount) || 0,
        dealer_name: dealerName.trim(),
        dealer_contact: dealerContact.trim(),
        source_location: sourceLocation.trim(),
        rate_per_kg: numericRate,
        total_amount: computedTotal,
        paid_amount: numericPaid,
        payment_mode: paymentMode,
        challan_or_vehicle: challanOrVehicle.trim(),
        notes: notes.trim(),
        inward_date: inwardDate,
        sync_to_ledger: syncToLedger,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save material inward'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between z-10">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {existingInward ? t('modalEditMaterial') : t('modalAddMaterial')}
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
          {/* Material Name + Quick Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Material Name *
            </label>
            <input
              type="text"
              required
              value={materialName}
              onChange={(e) => setMaterialName(e.target.value)}
              placeholder="e.g. MS Wire Coil"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {MATERIAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMaterialName(preset)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                    materialName === preset
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Weight (kg), Gauge, Coils/Bags */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Weight (kg) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="1000"
                className="w-full px-3 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Gauge (SWG)
              </label>
              <input
                type="text"
                value={gauge}
                onChange={(e) => setGauge(e.target.value)}
                placeholder="10 SWG"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Coils / Bags
              </label>
              <input
                type="number"
                min="0"
                value={coilOrBagCount}
                onChange={(e) => setCoilOrBagCount(e.target.value)}
                placeholder="10"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GAUGE_PRESETS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGauge(g)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                  gauge === g
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {/* Dealer / Source Section */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Where It Comes From (Dealer Info)
              </span>
              {suppliers.length > 0 && (
                <select
                  value={selectedPartyId}
                  onChange={(e) => handleSupplierPick(e.target.value)}
                  className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-700"
                >
                  <option value="">-- Pick Saved Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Dealer / Supplier Name *
                </label>
                <input
                  type="text"
                  required
                  value={dealerName}
                  onChange={(e) => setDealerName(e.target.value)}
                  placeholder="e.g. Bharat MS Wire Co."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Dealer Contact (Phone)
                </label>
                <input
                  type="tel"
                  value={dealerContact}
                  onChange={(e) => setDealerContact(e.target.value)}
                  placeholder="e.g. 9824099887"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                From City / Yard / Factory Location
              </label>
              <input
                type="text"
                value={sourceLocation}
                onChange={(e) => setSourceLocation(e.target.value)}
                placeholder="e.g. Bhavnagar Steel Yard"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Payment Section */}
          <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                Payment Details
              </span>
              <span className="text-xs font-bold text-rose-700">
                Pending: {formatINR(pendingAmount)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Rate / kg (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={ratePerKg}
                  onChange={(e) => {
                    setRatePerKg(e.target.value);
                    setTotalAmountOverride('');
                  }}
                  placeholder="65"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Total Bill (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={
                    totalAmountOverride !== ''
                      ? totalAmountOverride
                      : computedTotal || ''
                  }
                  onChange={(e) => setTotalAmountOverride(e.target.value)}
                  placeholder="65000"
                  className="w-full px-3 py-2 text-sm font-semibold bg-white border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Paid Now (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm font-semibold bg-white border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {t('paymentMode')}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_MODES.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setPaymentMode(m.value)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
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
          </div>

          {/* Extra Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Inward Date
              </label>
              <input
                type="date"
                required
                value={inwardDate}
                onChange={(e) => setInwardDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Challan / Vehicle No.
              </label>
              <input
                type="text"
                value={challanOrVehicle}
                onChange={(e) => setChallanOrVehicle(e.target.value)}
                placeholder="e.g. Challan #901 · GJ-03-BT-4120"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Other Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bright HB wire, 15-day credit"
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
            />
          </div>

          {!existingInward && (
            <label className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={syncToLedger}
                onChange={(e) => setSyncToLedger(e.target.checked)}
                className="mt-0.5 accent-amber-500"
              />
              <span>
                <strong>Sync with Party Khata Ledger:</strong> Automatically adds
                this bill &amp; payment under the dealer&apos;s account so{' '}
                <em>Money To Give</em> stays accurate.
              </span>
            </label>
          )}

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
                : existingInward
                  ? t('update')
                  : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

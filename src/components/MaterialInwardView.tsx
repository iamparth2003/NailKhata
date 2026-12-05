import { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  MapPin,
  PackagePlus,
  Phone,
  Search,
  Trash2,
} from 'lucide-react';
import type { MaterialInward, MaterialPaymentStatus } from '../types';
import {
  computeMaterialSummary,
  formatINR,
  MATERIAL_PAYMENT_META,
  roundCurrency,
} from '../lib/ledger';
import { getPaymentModeLabel, getPaymentStatusLabel } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface MaterialInwardViewProps {
  inwards: MaterialInward[];
  onAddInward: () => void;
  onEditInward: (inward: MaterialInward) => void;
  onOpenParty: (partyId: string) => void;
  onDeleteInward: (inwardId: string) => Promise<void>;
}

export function MaterialInwardView({
  inwards,
  onAddInward,
  onEditInward,
  onOpenParty,
  onDeleteInward,
}: MaterialInwardViewProps) {
  const { lang, t } = useI18n();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | MaterialPaymentStatus
  >('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inwards.filter((item) => {
      if (statusFilter !== 'ALL' && item.payment_status !== statusFilter) {
        return false;
      }
      if (q) {
        const text =
          `${item.material_name} ${item.gauge} ${item.dealer_name} ${item.dealer_contact} ${item.source_location} ${item.challan_or_vehicle}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [inwards, search, statusFilter]);

  const summary = useMemo(() => computeMaterialSummary(filtered), [filtered]);

  function handleExportCsv() {
    const escapeCell = (v: string | number) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      [
        'Date',
        'Material',
        'Weight (kg)',
        'Gauge',
        'Coils/Bags',
        'Dealer',
        'Contact',
        'From Location',
        'Rate/kg',
        'Total Amount',
        'Paid Amount',
        'Pending',
        'Status',
        'Mode',
        'Challan/Vehicle',
      ].join(','),
      ...filtered.map((m) =>
        [
          escapeCell(m.inward_date),
          escapeCell(m.material_name),
          escapeCell(m.weight_kg),
          escapeCell(m.gauge),
          escapeCell(m.coil_or_bag_count),
          escapeCell(m.dealer_name),
          escapeCell(m.dealer_contact),
          escapeCell(m.source_location),
          escapeCell(m.rate_per_kg),
          escapeCell(m.total_amount),
          escapeCell(m.paid_amount),
          escapeCell(roundCurrency(Math.max(0, m.total_amount - m.paid_amount))),
          escapeCell(MATERIAL_PAYMENT_META[m.payment_status].label),
          escapeCell(m.payment_mode),
          escapeCell(m.challan_or_vehicle),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'material_inward_register.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-slate-900 text-white p-4">
          <div className="text-[11px] font-semibold text-slate-400">
            {t('totalMaterialIn')}
          </div>
          <div className="text-xl font-bold mt-1">
            {summary.totalKg.toLocaleString('en-IN')} kg
          </div>
          <div className="text-xs text-slate-300 mt-0.5">
            {summary.totalEntries} {t('allLoads')}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('totalBillValue')}
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {formatINR(summary.totalBillAmount)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{t('navMaterial')}</div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('paidSoFar')}
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-1">
            {formatINR(summary.totalPaid)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{t('paidStatus')}</div>
        </div>

        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4">
          <div className="text-[11px] font-semibold text-rose-700">
            {t('pendingPayment')}
          </div>
          <div className="text-xl font-bold text-rose-800 mt-1">
            {formatINR(summary.totalPending)}
          </div>
          <div className="text-xs text-rose-700 mt-0.5">{t('toGive')}</div>
        </div>
      </div>

      {/* Search + Actions */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchMaterialPlaceholder')}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>{t('csv')}</span>
          </button>

          <button
            type="button"
            onClick={onAddInward}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold shadow-xs transition"
          >
            <PackagePlus className="w-4 h-4" />
            <span>{t('addMaterialIn')}</span>
          </button>
        </div>
      </div>

      {/* Payment Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'ALL', label: t('allLoads') },
            { id: 'UNPAID', label: t('unpaidStatus') },
            { id: 'PARTIAL', label: t('partiallyPaidStatus') },
            { id: 'PAID', label: t('paidStatus') },
          ] as const
        ).map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStatusFilter(st.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              statusFilter === st.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Material Inward Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          No material inward records match your filter. Tap{' '}
          <strong>&ldquo;Add Material In&rdquo;</strong> to record wire coils or
          raw materials arriving at your factory.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const payMeta = MATERIAL_PAYMENT_META[item.payment_status];
            const pending = roundCurrency(
              Math.max(0, item.total_amount - item.paid_amount)
            );

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-slate-900">
                        {item.material_name}
                      </h3>
                      {item.gauge && item.gauge !== 'N/A' && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                          {item.gauge}
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${payMeta.badgeClass}`}
                      >
                        {getPaymentStatusLabel(lang, item.payment_status)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>{item.inward_date}</span>
                      <span className="font-semibold text-slate-800">
                        {item.weight_kg.toLocaleString('en-IN')} kg
                      </span>
                      {item.coil_or_bag_count > 0 && (
                        <span>{item.coil_or_bag_count} coils/bags</span>
                      )}
                      {item.rate_per_kg > 0 && (
                        <span>@ {formatINR(item.rate_per_kg)}/kg</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditInward(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                      title="Edit or update payment"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{t('edit')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete inward record for ${item.material_name}?`
                          )
                        ) {
                          void onDeleteInward(item.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Dealer + Payment Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">
                      {t('fromDealer')}
                    </div>
                    <div className="font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                      {item.party_id ? (
                        <button
                          type="button"
                          onClick={() => onOpenParty(item.party_id!)}
                          className="text-amber-800 hover:underline text-left"
                        >
                          {item.dealer_name} &rarr;
                        </button>
                      ) : (
                        <span>{item.dealer_name}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-slate-600">
                      {item.dealer_contact && (
                        <a
                          href={`tel:${item.dealer_contact}`}
                          className="inline-flex items-center gap-1 hover:text-slate-900 font-medium"
                        >
                          <Phone className="w-3 h-3" />
                          {item.dealer_contact}
                        </a>
                      )}
                      {item.source_location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {item.source_location}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 sm:text-right">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">
                      {t('paymentLabel')} ({getPaymentModeLabel(lang, item.payment_mode)})
                    </div>
                    <div className="font-bold text-slate-900 text-sm">
                      {t('totalLabel')}: {formatINR(item.total_amount)}
                    </div>
                    <div className="flex sm:justify-end gap-3">
                      <span className="text-emerald-700 font-semibold">
                        {t('paidLabel')}: {formatINR(item.paid_amount)}
                      </span>
                      <span
                        className={`font-semibold ${
                          pending > 0 ? 'text-rose-700' : 'text-slate-500'
                        }`}
                      >
                        {t('dueLabel')}: {formatINR(pending)}
                      </span>
                    </div>
                  </div>
                </div>

                {(item.challan_or_vehicle || item.notes) && (
                  <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                    {item.challan_or_vehicle && (
                      <span className="font-medium text-slate-700">
                        {item.challan_or_vehicle}
                      </span>
                    )}
                    {item.notes && <span>{item.notes}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

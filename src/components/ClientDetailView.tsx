import {
  ArrowLeft,
  Download,
  Edit3,
  IndianRupee,
  Package,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  ClientDispatch,
  ClientPayment,
  ClientWithSummary,
} from '../types';
import { formatINR, INCOME_BILLING_META } from '../lib/ledger';
import { getBillingTypeLabel, getPaymentModeLabel } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface ClientDetailViewProps {
  client: ClientWithSummary;
  dispatches: ClientDispatch[];
  payments: ClientPayment[];
  onBack: () => void;
  onEditClient: () => void;
  onDeleteClient: () => Promise<void>;
  onAddDispatch: () => void;
  onEditDispatch: (dispatch: ClientDispatch) => void;
  onDeleteDispatch: (dispatchId: string) => Promise<void>;
  onAddPayment: () => void;
  onEditPayment: (payment: ClientPayment) => void;
  onDeletePayment: (paymentId: string) => Promise<void>;
}

export function ClientDetailView({
  client,
  dispatches,
  payments,
  onBack,
  onEditClient,
  onDeleteClient,
  onAddDispatch,
  onEditDispatch,
  onDeleteDispatch,
  onAddPayment,
  onEditPayment,
  onDeletePayment,
}: ClientDetailViewProps) {
  const { lang, t } = useI18n();
  function handleExportCsv() {
    const escapeCell = (v: string | number) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      [
        'Record Type',
        'Date',
        'Details',
        'Box Count',
        'Box Price',
        'Billing Type',
        'GST Amount',
        'Total / Received Amount',
        'Mode / Ref',
      ].join(','),
      ...dispatches.map((d) =>
        [
          'Material Sent',
          escapeCell(d.dispatch_date),
          escapeCell(d.material_description),
          escapeCell(d.box_count),
          escapeCell(d.box_price),
          escapeCell(INCOME_BILLING_META[d.billing_type].label),
          escapeCell(d.gst_amount),
          escapeCell(d.total_amount),
          escapeCell(d.notes),
        ].join(',')
      ),
      ...payments.map((p) =>
        [
          'Payment Received',
          escapeCell(p.payment_date),
          escapeCell(p.notes || 'Payment'),
          '',
          '',
          escapeCell(INCOME_BILLING_META[p.billing_type].label),
          '',
          escapeCell(p.amount),
          escapeCell(`${p.payment_mode} ${p.reference_no}`.trim()),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${client.client_name.replace(/\s+/g, '_').toLowerCase()}_boxes_payments.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* Breadcrumb + Client Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('backToClients')}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('csv')}</span>
          </button>
          <button
            type="button"
            onClick={onEditClient}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{t('editClientBoxPrice')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  `Delete client "${client.client_name}" and all their dispatches & payments?`
                )
              ) {
                void onDeleteClient();
              }
            }}
            className="p-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600"
            title="Delete client"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Client Banner */}
      <div className="rounded-2xl bg-slate-900 text-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold">{client.client_name}</h2>
            <button
              type="button"
              onClick={onEditClient}
              className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 hover:bg-amber-400 transition"
              title="Click to update box price"
            >
              <Package className="w-3.5 h-3.5" />
              <span>{t('boxPrice')}: {formatINR(client.default_box_price)}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            {client.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" />
                {client.phone}
              </span>
            )}
            {client.city && <span>{client.city}</span>}
            {client.notes && <span className="text-slate-400">{client.notes}</span>}
          </div>
        </div>

        <div className="sm:text-right">
          <div className="text-xs font-semibold text-slate-400 uppercase">
            {t('pendingToReceive')}
          </div>
          <div
            className={`text-2xl font-bold mt-0.5 ${
              client.pending_balance > 0 ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {formatINR(Math.abs(client.pending_balance))}
          </div>
          <div className="text-xs text-slate-300">
            {client.pending_balance > 0
              ? t('pending')
              : client.pending_balance < 0
                ? t('received')
                : t('settled')}
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-slate-200 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('totalBoxesSent')}
          </div>
          <div className="text-lg font-bold text-slate-900 mt-0.5">
            {client.total_boxes_sent} {t('boxes')}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3.5">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('totalDispatchBill')}
          </div>
          <div className="text-lg font-bold text-slate-900 mt-0.5">
            {formatINR(client.total_billed)}
          </div>
        </div>
        <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5">
          <div className="text-[11px] font-semibold text-sky-800">
            {t('receivedWithGst')}
          </div>
          <div className="text-lg font-bold text-sky-900 mt-0.5">
            {formatINR(client.total_received_gst)}
          </div>
        </div>
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5">
          <div className="text-[11px] font-semibold text-emerald-800">
            {t('receivedCashNoGst')}
          </div>
          <div className="text-lg font-bold text-emerald-900 mt-0.5">
            {formatINR(client.total_received_cash)}
          </div>
        </div>
      </div>

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onAddDispatch}
          className="p-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 shadow-xs transition"
        >
          <Plus className="w-4 h-4" />
          <span>{t('sendMaterialBoxes')}</span>
        </button>

        <button
          type="button"
          onClick={onAddPayment}
          className="p-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs transition"
        >
          <IndianRupee className="w-4 h-4" />
          <span>{t('receivePaymentGstCash')}</span>
        </button>
      </div>

      {/* Two Sections: Material Dispatches & Payments Received */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Material Sent (Boxes) */}
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {t('materialSentBoxes')} ({dispatches.length})
            </h3>
            <button
              type="button"
              onClick={onAddDispatch}
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              + {t('sendMaterialBoxes')}
            </button>
          </div>

          {dispatches.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No boxes sent to {client.client_name} yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dispatches.map((d) => {
                const meta = INCOME_BILLING_META[d.billing_type];
                return (
                  <div
                    key={d.id}
                    className="p-3.5 flex items-start justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900">
                          {d.material_description}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                        >
                          {d.billing_type === 'WITH_GST'
                            ? `With GST (${d.gst_rate}%)`
                            : 'No GST'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {d.dispatch_date} ·{' '}
                        <strong className="text-slate-700">
                          {d.box_count} boxes
                        </strong>{' '}
                        × {formatINR(d.box_price)}/box
                      </div>
                      {d.notes && (
                        <div className="text-xs text-slate-500">{d.notes}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="text-right mr-1">
                        <div className="text-sm font-bold text-slate-900">
                          {formatINR(d.total_amount)}
                        </div>
                        {d.billing_type === 'WITH_GST' && (
                          <div className="text-[10px] text-slate-500">
                            incl. GST {formatINR(d.gst_amount)}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditDispatch(d)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Edit dispatch"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Delete this box dispatch?')) {
                            void onDeleteDispatch(d.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete dispatch"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payments Received (GST & Without GST Cash) */}
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {t('paymentsReceived')} ({payments.length})
            </h3>
            <button
              type="button"
              onClick={onAddPayment}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              + {t('receivePaymentGstCash')}
            </button>
          </div>

          {payments.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              {t('receivePaymentGstCash')}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {payments.map((p) => {
                const meta = INCOME_BILLING_META[p.billing_type];
                return (
                  <div
                    key={p.id}
                    className="p-3.5 flex items-start justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                        >
                          {getBillingTypeLabel(lang, p.billing_type)}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          {getPaymentModeLabel(lang, p.payment_mode)}
                        </span>
                        <span className="text-xs text-slate-500">
                          {p.payment_date}
                        </span>
                      </div>
                      {(p.reference_no || p.notes) && (
                        <div className="text-xs text-slate-600">
                          {[p.reference_no, p.notes].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="text-sm font-bold text-emerald-700 mr-1">
                        +{formatINR(p.amount)}
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditPayment(p)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Edit payment"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Delete this payment?')) {
                            void onDeletePayment(p.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete payment"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

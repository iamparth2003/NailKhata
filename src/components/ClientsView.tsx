import { useMemo, useState } from 'react';
import { ChevronRight, Edit3, Package, Phone, Plus, Search } from 'lucide-react';
import type { Client, ClientWithSummary } from '../types';
import { formatINR, roundCurrency } from '../lib/ledger';
import { useI18n } from '../lib/LanguageContext';

interface ClientsViewProps {
  clients: ClientWithSummary[];
  onSelectClient: (clientId: string) => void;
  onAddClient: () => void;
  onEditClient: (client: Client) => void;
}

export function ClientsView({
  clients,
  onSelectClient,
  onAddClient,
  onEditClient,
}: ClientsViewProps) {
  const { t } = useI18n();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (!q) return true;
      return `${c.client_name} ${c.phone} ${c.city} ${c.notes}`
        .toLowerCase()
        .includes(q);
    });
  }, [clients, search]);

  const totals = useMemo(() => {
    let boxes = 0;
    let billed = 0;
    let gst = 0;
    let cash = 0;
    let pending = 0;
    for (const c of filtered) {
      boxes += c.total_boxes_sent;
      billed += c.total_billed;
      gst += c.total_received_gst;
      cash += c.total_received_cash;
      pending += c.pending_balance;
    }
    return {
      boxes: roundCurrency(boxes),
      billed: roundCurrency(billed),
      gst: roundCurrency(gst),
      cash: roundCurrency(cash),
      pending: roundCurrency(pending),
    };
  }, [filtered]);

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-slate-900 text-white p-4">
          <div className="text-[11px] font-semibold text-slate-400">
            {t('totalBoxesSent')}
          </div>
          <div className="text-2xl font-bold mt-1">
            {totals.boxes.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-300 mt-0.5">
            {filtered.length} {t('navClientsShort')}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-[11px] font-semibold text-slate-500">
            {t('totalDispatchBill')}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatINR(totals.billed)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{t('boxes')}</div>
        </div>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <div className="text-[11px] font-semibold text-emerald-800">
            {t('receivedGstCash')}
          </div>
          <div className="text-2xl font-bold text-emerald-900 mt-1">
            {formatINR(roundCurrency(totals.gst + totals.cash))}
          </div>
          <div className="text-xs text-emerald-700 mt-0.5">
            GST {formatINR(totals.gst)} · {formatINR(totals.cash)}
          </div>
        </div>

        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
          <div className="text-[11px] font-semibold text-amber-900">
            {t('pendingBalance')}
          </div>
          <div className="text-2xl font-bold text-amber-950 mt-1">
            {formatINR(Math.abs(totals.pending))}
          </div>
          <div className="text-xs text-amber-800 mt-0.5">
            {totals.pending >= 0 ? t('toReceive') : t('settled')}
          </div>
        </div>
      </div>

      {/* Search & Add Client */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchClientsPlaceholder')}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <button
          type="button"
          onClick={onAddClient}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold shadow-xs transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addClient')}</span>
        </button>
      </div>

      {/* Client Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          No clients found. Tap <strong>&ldquo;Add Client&rdquo;</strong> to add
          a client and set their dynamic per-box price.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((client) => (
            <div
              key={client.id}
              onClick={() => onSelectClient(client.id)}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 hover:border-amber-300 cursor-pointer transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {client.client_name}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                      <Package className="w-3 h-3" />
                      {formatINR(client.default_box_price)} {t('perBox')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                    {client.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {client.phone}
                      </span>
                    )}
                    {client.city && <span>{client.city}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditClient(client);
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    title="Edit client or box price"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <div className="text-slate-500">{t('boxes')}</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {client.total_boxes_sent}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t('billed')}</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {formatINR(client.total_billed)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t('received')}</div>
                  <div className="font-bold text-emerald-700 mt-0.5">
                    {formatINR(client.total_received)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t('pending')}</div>
                  <div
                    className={`font-bold mt-0.5 ${
                      client.pending_balance > 0
                        ? 'text-rose-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {formatINR(Math.abs(client.pending_balance))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  GST: <strong>{formatINR(client.total_received_gst)}</strong>{' '}
                  · {t('withoutGstCashLabel')}:{' '}
                  <strong>{formatINR(client.total_received_cash)}</strong>
                </span>
                <span className="text-amber-700 font-semibold">
                  {t('openDetails')} &rarr;
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

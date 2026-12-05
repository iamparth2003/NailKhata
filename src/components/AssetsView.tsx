import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {
  Asset,
  AssetStatus,
  AssetWithMaintenance,
  MaintenanceLog,
} from '../types';
import {
  ASSET_CATEGORY_META,
  ASSET_STATUS_META,
  formatINR,
} from '../lib/ledger';
import { getAssetCategoryLabel, getAssetStatusLabel } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface AssetsViewProps {
  assets: AssetWithMaintenance[];
  maintenanceLogs: MaintenanceLog[];
  onAddAsset: () => void;
  onEditAsset: (asset: Asset) => void;
  onAddMaintenance: (asset: Asset) => void;
  onEditMaintenance: (asset: Asset, log: MaintenanceLog) => void;
  onDeleteMaintenance: (logId: string) => Promise<void>;
  onChangeStatus: (assetId: string, status: AssetStatus) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
}

const STATUS_OPTIONS: AssetStatus[] = [
  'ACTIVE',
  'MAINTENANCE',
  'IDLE',
  'RETIRED',
];

export function AssetsView({
  assets,
  maintenanceLogs,
  onAddAsset,
  onEditAsset,
  onAddMaintenance,
  onEditMaintenance,
  onDeleteMaintenance,
  onChangeStatus,
  onDeleteAsset,
}: AssetsViewProps) {
  const { lang, t } = useI18n();
  const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);

  const totalCurrentValue = assets
    .filter((a) => a.status !== 'RETIRED')
    .reduce((sum, a) => sum + a.current_value, 0);
  const totalMaintenanceSpend = assets.reduce(
    (sum, a) => sum + a.total_maintenance_cost,
    0
  );
  const runningCount = assets.filter((a) => a.status === 'ACTIVE').length;

  return (
    <div className="space-y-4">
      {/* Asset Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-slate-900 text-white p-4">
          <div className="text-xs font-semibold text-slate-400">
            {t('activeMachineryValue')}
          </div>
          <div className="text-2xl font-bold mt-1">
            {formatINR(totalCurrentValue)}
          </div>
          <div className="text-xs text-slate-300 mt-0.5">
            {runningCount} / {assets.length} {t('running')}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500">
            {t('totalMaintenanceSpend')}
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-1">
            {formatINR(totalMaintenanceSpend)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {maintenanceLogs.length} {t('repairHistory')}
          </div>
        </div>

        <button
          type="button"
          onClick={onAddAsset}
          className="rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 p-4 text-left flex items-center justify-between transition shadow-xs"
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wide">
              {t('factoryAssets')}
            </div>
            <div className="text-base font-bold mt-1">
              + {t('addMachineAsset')}
            </div>
          </div>
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {/* Asset Cards */}
      {assets.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          No factory assets added yet. Add your nail-making machines, polishing
          drums, dies, or weighing scales.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {assets.map((asset) => {
            const catMeta = ASSET_CATEGORY_META[asset.category];
            const statusMeta = ASSET_STATUS_META[asset.status];
            const logs = maintenanceLogs.filter(
              (m) => m.asset_id === asset.id
            );
            const isExpanded = expandedAssetId === asset.id;

            return (
              <div
                key={asset.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-slate-900">
                        {asset.name}
                      </h3>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${catMeta.badgeClass}`}
                      >
                        {getAssetCategoryLabel(lang, asset.category)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {asset.machine_code ? `${asset.machine_code} · ` : ''}
                      {asset.assigned_operator
                        ? `${t('operatorLabel')}: ${asset.assigned_operator}`
                        : t('unassigned')}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={asset.status}
                      onChange={(e) =>
                        void onChangeStatus(
                          asset.id,
                          e.target.value as AssetStatus
                        )
                      }
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer ${statusMeta.badgeClass}`}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {getAssetStatusLabel(lang, st)}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => onEditAsset(asset)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Edit asset"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete asset "${asset.name}"?`)) {
                          void onDeleteAsset(asset.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete asset"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <div className="text-slate-500">{t('purchaseCost')}</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {formatINR(asset.purchase_cost)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">{t('currentValue')}</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {formatINR(asset.current_value)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">{t('repairsSpent')}</div>
                    <div className="font-bold text-amber-700 mt-0.5">
                      {formatINR(asset.total_maintenance_cost)}
                    </div>
                  </div>
                </div>

                {asset.notes && (
                  <p className="text-xs text-slate-600">{asset.notes}</p>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedAssetId(isExpanded ? null : asset.id)
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                    <span>
                      {t('repairHistory')} ({logs.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAddMaintenance(asset)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    <Wrench className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t('logRepair')}</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-2 space-y-2 border-t border-slate-100">
                    {logs.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No maintenance records yet.
                      </p>
                    ) : (
                      logs.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-xl bg-slate-50 px-3 py-2 flex items-start justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-slate-800">
                              {log.description}
                            </div>
                            <div className="text-slate-500">
                              {log.service_date}
                              {log.performed_by ? ` · ${log.performed_by}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-bold text-amber-700">
                              {formatINR(log.cost)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onEditMaintenance(asset, log)}
                              className="p-1 rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                              title="Edit repair log"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm('Delete this repair log?')) {
                                  void onDeleteMaintenance(log.id);
                                }
                              }}
                              className="p-1 rounded-md text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                              title="Delete repair log"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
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

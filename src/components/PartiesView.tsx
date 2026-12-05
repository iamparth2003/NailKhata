import { useMemo, useState } from 'react';
import { ChevronRight, Phone, Plus, Search } from 'lucide-react';
import type { PartyType, PartyWithBalance } from '../types';
import { formatINR, PARTY_TYPE_META } from '../lib/ledger';
import { getPartyTypeLabel } from '../lib/i18n';
import { useI18n } from '../lib/LanguageContext';

interface PartiesViewProps {
  parties: PartyWithBalance[];
  onSelectParty: (partyId: string) => void;
  onAddParty: () => void;
}

type BalanceFilter = 'ALL' | 'TO_RECEIVE' | 'TO_PAY' | 'SETTLED';

export function PartiesView({
  parties,
  onSelectParty,
  onAddParty,
}: PartiesViewProps) {
  const { lang, t } = useI18n();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | PartyType>('ALL');
  const [balanceFilter, setBalanceFilter] = useState<BalanceFilter>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parties
      .filter((p) => {
        if (typeFilter !== 'ALL' && p.party_type !== typeFilter) return false;
        if (balanceFilter === 'TO_RECEIVE' && p.balance <= 0) return false;
        if (balanceFilter === 'TO_PAY' && p.balance >= 0) return false;
        if (balanceFilter === 'SETTLED' && p.balance !== 0) return false;
        if (q) {
          const haystack = `${p.name} ${p.phone} ${p.city_or_address}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
  }, [parties, search, typeFilter, balanceFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPartiesPlaceholder')}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <button
          type="button"
          onClick={onAddParty}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold shadow-xs transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addPersonParty')}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', 'BUYER', 'SUPPLIER', 'WORKER', 'VENDOR'] as const).map((pt) => (
          <button
            key={pt}
            type="button"
            onClick={() => setTypeFilter(pt)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              typeFilter === pt
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {pt === 'ALL' ? t('allRoles') : getPartyTypeLabel(lang, pt)}
          </button>
        ))}

        <div className="h-4 w-px bg-slate-300 mx-1 hidden sm:block" />

        {(
          [
            { id: 'ALL', label: t('anyBalance') },
            { id: 'TO_RECEIVE', label: t('toReceive') },
            { id: 'TO_PAY', label: t('toGive') },
            { id: 'SETTLED', label: t('settled') },
          ] as const
        ).map((bf) => (
          <button
            key={bf.id}
            type="button"
            onClick={() => setBalanceFilter(bf.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              balanceFilter === bf.id
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {bf.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {t('addPersonParty')}
          </div>
        ) : (
          filtered.map((party) => {
            const typeMeta = PARTY_TYPE_META[party.party_type];
            const isReceive = party.balance > 0;
            const isPay = party.balance < 0;

            return (
              <button
                key={party.id}
                type="button"
                onClick={() => onSelectParty(party.id)}
                className="w-full p-4 flex items-center justify-between gap-3 hover:bg-slate-50 text-left transition"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm sm:text-base text-slate-900 truncate">
                      {party.name}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${typeMeta.badgeClass}`}
                    >
                      {getPartyTypeLabel(lang, party.party_type)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                    {party.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {party.phone}
                      </span>
                    )}
                    {party.city_or_address && (
                      <span>{party.city_or_address}</span>
                    )}
                    <span>{party.entry_count} {t('navCashbookShort')}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <div
                      className={`text-sm sm:text-base font-bold ${
                        isReceive
                          ? 'text-emerald-700'
                          : isPay
                            ? 'text-rose-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {formatINR(Math.abs(party.balance))}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      {isReceive
                        ? t('toReceive')
                        : isPay
                          ? t('toGive')
                          : t('settled')}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

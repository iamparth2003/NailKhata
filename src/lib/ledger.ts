import type {
  Asset,
  AssetCategory,
  AssetStatus,
  AssetWithMaintenance,
  Client,
  ClientDispatch,
  ClientPayment,
  ClientWithSummary,
  DashboardSummary,
  EntryType,
  Expense,
  ExpenseCategory,
  Income,
  IncomeBillingType,
  LedgerEntry,
  LedgerEntryWithBalance,
  MaintenanceLog,
  MaterialInward,
  MaterialPaymentStatus,
  Party,
  PartyType,
  PartyWithBalance,
  PaymentMode,
} from '../types';

export const PARTY_TYPE_META: Record<
  PartyType,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  BUYER: {
    label: 'Seller / Buyer',
    shortLabel: 'Buyer',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  SUPPLIER: {
    label: 'Wire / Raw Supplier',
    shortLabel: 'Supplier',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  WORKER: {
    label: 'Worker / Staff',
    shortLabel: 'Worker',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  VENDOR: {
    label: 'Transport / Vendor',
    shortLabel: 'Vendor',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const ENTRY_TYPE_META: Record<
  EntryType,
  {
    label: string;
    shortLabel: string;
    helperText: string;
    direction: 'UP' | 'DOWN';
    badgeClass: string;
    amountClass: string;
  }
> = {
  SALE_CREDIT: {
    label: 'Sold / Gave Credit',
    shortLabel: 'Bill / Gave',
    helperText: 'Increases money to receive from this person',
    direction: 'UP',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amountClass: 'text-emerald-700',
  },
  PAYMENT_IN: {
    label: 'Payment Received',
    shortLabel: 'Got Money',
    helperText: 'Money received from this person (Cash / UPI / Bank)',
    direction: 'DOWN',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    amountClass: 'text-teal-700',
  },
  PURCHASE_CREDIT: {
    label: 'Bought / Expense Owed',
    shortLabel: 'Owe / Bill',
    helperText: 'Increases money you need to give to this person',
    direction: 'DOWN',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    amountClass: 'text-rose-700',
  },
  PAYMENT_OUT: {
    label: 'Payment Given',
    shortLabel: 'Paid Money',
    helperText: 'Money you paid to this person (Cash / UPI / Bank)',
    direction: 'UP',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    amountClass: 'text-orange-700',
  },
};

export const PAYMENT_MODES: { value: PaymentMode; label: string }[] = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK', label: 'Bank' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'CREDIT', label: 'On Credit' },
];

export const ASSET_CATEGORY_META: Record<
  AssetCategory,
  { label: string; badgeClass: string }
> = {
  NAIL_MACHINE: {
    label: 'Nail Making Machine',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  WIRE_DRAWING: {
    label: 'Wire Drawing Unit',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  POLISHING: {
    label: 'Polishing Drum',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  TOOL_DIE: {
    label: 'Die / Cutter / Tool',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  VEHICLE: {
    label: 'Vehicle / Loader',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  WEIGHING_OTHER: {
    label: 'Scale / Other Asset',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
};

export const ASSET_STATUS_META: Record<
  AssetStatus,
  { label: string; badgeClass: string }
> = {
  ACTIVE: {
    label: 'Running',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  MAINTENANCE: {
    label: 'In Repair',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  IDLE: {
    label: 'Idle',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  RETIRED: {
    label: 'Retired',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const MATERIAL_PAYMENT_META: Record<
  MaterialPaymentStatus,
  { label: string; badgeClass: string }
> = {
  PAID: {
    label: 'Paid',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  PARTIAL: {
    label: 'Partial Paid',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  UNPAID: {
    label: 'Pending / Credit',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export function deriveMaterialPaymentStatus(
  totalAmount: number,
  paidAmount: number
): MaterialPaymentStatus {
  const total = roundCurrency(Math.max(0, totalAmount));
  const paid = roundCurrency(Math.max(0, paidAmount));
  if (total === 0 || paid >= total) return 'PAID';
  if (paid > 0) return 'PARTIAL';
  return 'UNPAID';
}

export function computeMaterialSummary(inwards: MaterialInward[]) {
  let totalKg = 0;
  let totalBillAmount = 0;
  let totalPaid = 0;

  for (const item of inwards) {
    totalKg += item.weight_kg;
    totalBillAmount += item.total_amount;
    totalPaid += item.paid_amount;
  }

  return {
    totalEntries: inwards.length,
    totalKg: roundCurrency(totalKg),
    totalBillAmount: roundCurrency(totalBillAmount),
    totalPaid: roundCurrency(totalPaid),
    totalPending: roundCurrency(Math.max(0, totalBillAmount - totalPaid)),
  };
}

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; badgeClass: string }
> = {
  ELECTRICITY: {
    label: 'Electricity / Power',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  LABOR: {
    label: 'Wages / Labor',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  CONSUMABLES: {
    label: 'Oil / Dies / Consumables',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  TRANSPORT: {
    label: 'Transport / Freight',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  PACKAGING: {
    label: 'Bags / Cartons',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  RENT_OTHER: {
    label: 'Rent / Other',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

/** Resolves exact paid_amount for Paid / Unpaid / Partially Paid expense states. */
export function resolveExpensePaidAmount(
  status: MaterialPaymentStatus,
  totalAmount: number,
  partialPaidAmount: number
): number {
  const total = roundCurrency(Math.max(0, totalAmount));
  if (status === 'PAID') return total;
  if (status === 'UNPAID') return 0;
  return roundCurrency(Math.min(total, Math.max(0, partialPaidAmount)));
}

export function computeExpenseSummary(expenses: Expense[]) {
  let totalAmount = 0;
  let totalPaid = 0;

  for (const exp of expenses) {
    totalAmount += exp.amount;
    totalPaid += exp.paid_amount;
  }

  return {
    totalCount: expenses.length,
    totalAmount: roundCurrency(totalAmount),
    totalPaid: roundCurrency(totalPaid),
    totalPending: roundCurrency(Math.max(0, totalAmount - totalPaid)),
    unpaidOrPartialCount: expenses.filter((e) => e.payment_status !== 'PAID')
      .length,
  };
}

export const INCOME_BILLING_META: Record<
  IncomeBillingType,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  WITH_GST: {
    label: 'With GST',
    shortLabel: 'GST Bill',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  WITHOUT_GST: {
    label: 'Without GST (Cash)',
    shortLabel: 'Cash / No GST',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export function computeIncomeTotals(
  billingType: IncomeBillingType,
  baseAmount: number,
  gstRate: number
) {
  const cleanBase = roundCurrency(Math.max(0, baseAmount));
  if (billingType === 'WITHOUT_GST') {
    return {
      amount: cleanBase,
      gst_rate: 0,
      gst_amount: 0,
      total_amount: cleanBase,
    };
  }
  const cleanRate = roundCurrency(Math.max(0, gstRate));
  const gst_amount = roundCurrency((cleanBase * cleanRate) / 100);
  return {
    amount: cleanBase,
    gst_rate: cleanRate,
    gst_amount,
    total_amount: roundCurrency(cleanBase + gst_amount),
  };
}

export function computeIncomeSummary(incomes: Income[]) {
  let totalAll = 0;
  let totalWithGst = 0;
  let totalGstCollected = 0;
  let totalWithoutGst = 0;

  for (const inc of incomes) {
    totalAll += inc.total_amount;
    if (inc.billing_type === 'WITH_GST') {
      totalWithGst += inc.total_amount;
      totalGstCollected += inc.gst_amount;
    } else {
      totalWithoutGst += inc.total_amount;
    }
  }

  return {
    totalCount: incomes.length,
    totalAll: roundCurrency(totalAll),
    totalWithGst: roundCurrency(totalWithGst),
    totalGstCollected: roundCurrency(totalGstCollected),
    totalWithoutGst: roundCurrency(totalWithoutGst),
  };
}

export function attachClientSummaries(
  clients: Client[],
  dispatches: ClientDispatch[],
  payments: ClientPayment[]
): ClientWithSummary[] {
  const dispatchesByClient = new Map<string, ClientDispatch[]>();
  for (const d of dispatches) {
    const list = dispatchesByClient.get(d.client_id);
    if (list) list.push(d);
    else dispatchesByClient.set(d.client_id, [d]);
  }

  const paymentsByClient = new Map<string, ClientPayment[]>();
  for (const p of payments) {
    const list = paymentsByClient.get(p.client_id);
    if (list) list.push(p);
    else paymentsByClient.set(p.client_id, [p]);
  }

  return clients.map((client) => {
    const cDispatches = dispatchesByClient.get(client.id) ?? [];
    const cPayments = paymentsByClient.get(client.id) ?? [];

    let totalBoxes = 0;
    let totalBilled = 0;
    for (const d of cDispatches) {
      totalBoxes += d.box_count;
      totalBilled += d.total_amount;
    }

    let receivedGst = 0;
    let receivedCash = 0;
    for (const p of cPayments) {
      if (p.billing_type === 'WITH_GST') receivedGst += p.amount;
      else receivedCash += p.amount;
    }

    const totalReceived = roundCurrency(receivedGst + receivedCash);

    return {
      ...client,
      total_boxes_sent: roundCurrency(totalBoxes),
      total_billed: roundCurrency(totalBilled),
      total_received_gst: roundCurrency(receivedGst),
      total_received_cash: roundCurrency(receivedCash),
      total_received: totalReceived,
      pending_balance: roundCurrency(totalBilled - totalReceived),
      dispatch_count: cDispatches.length,
      payment_count: cPayments.length,
    };
  });
}

/** Rounds currency values to 2 decimal places safely. */
export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Formats an amount in INR (₹) using Indian numbering commas. */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Signed balance impact from the factory owner's perspective:
 * Positive balance = To Receive; Negative balance = To Pay.
 */
export function getEntrySignedDelta(entryType: EntryType, amount: number): number {
  const cleanAmount = roundCurrency(Math.abs(amount));
  switch (entryType) {
    case 'SALE_CREDIT':
    case 'PAYMENT_OUT':
      return cleanAmount;
    case 'PAYMENT_IN':
    case 'PURCHASE_CREDIT':
      return -cleanAmount;
  }
}

export function computePartyBalance(
  openingBalance: number,
  entries: Pick<LedgerEntry, 'entry_type' | 'amount'>[]
): number {
  const total = entries.reduce(
    (sum, entry) => sum + getEntrySignedDelta(entry.entry_type, entry.amount),
    openingBalance
  );
  return roundCurrency(total);
}

/** Computes chronological running balances for a single party's entries. */
export function buildRunningLedger(
  openingBalance: number,
  entries: LedgerEntry[]
): LedgerEntryWithBalance[] {
  const chronological = [...entries].sort((a, b) => {
    const dateDiff = a.entry_date.localeCompare(b.entry_date);
    if (dateDiff !== 0) return dateDiff;
    return a.created_at.localeCompare(b.created_at);
  });

  let running = roundCurrency(openingBalance);
  return chronological.map((entry) => {
    const signed_delta = getEntrySignedDelta(entry.entry_type, entry.amount);
    running = roundCurrency(running + signed_delta);
    return {
      ...entry,
      signed_delta,
      running_balance: running,
    };
  });
}

export function attachPartyBalances(
  parties: Party[],
  entries: LedgerEntry[]
): PartyWithBalance[] {
  const entriesByParty = new Map<string, LedgerEntry[]>();
  for (const entry of entries) {
    const list = entriesByParty.get(entry.party_id);
    if (list) {
      list.push(entry);
    } else {
      entriesByParty.set(entry.party_id, [entry]);
    }
  }

  return parties.map((party) => {
    const partyEntries = entriesByParty.get(party.id) ?? [];
    const balance = computePartyBalance(party.opening_balance, partyEntries);
    const lastEntryDate =
      partyEntries.length > 0
        ? partyEntries.reduce(
            (latest, e) => (e.entry_date > latest ? e.entry_date : latest),
            partyEntries[0].entry_date
          )
        : null;

    return {
      ...party,
      balance,
      entry_count: partyEntries.length,
      last_entry_date: lastEntryDate,
    };
  });
}

export function attachAssetMaintenance(
  assets: Asset[],
  logs: MaintenanceLog[]
): AssetWithMaintenance[] {
  const logsByAsset = new Map<string, MaintenanceLog[]>();
  for (const log of logs) {
    const list = logsByAsset.get(log.asset_id);
    if (list) {
      list.push(log);
    } else {
      logsByAsset.set(log.asset_id, [log]);
    }
  }

  return assets.map((asset) => {
    const assetLogs = logsByAsset.get(asset.id) ?? [];
    const totalCost = roundCurrency(
      assetLogs.reduce((sum, l) => sum + l.cost, 0)
    );
    const lastDate =
      assetLogs.length > 0
        ? assetLogs.reduce(
            (latest, l) => (l.service_date > latest ? l.service_date : latest),
            assetLogs[0].service_date
          )
        : null;

    return {
      ...asset,
      total_maintenance_cost: totalCost,
      maintenance_count: assetLogs.length,
      last_service_date: lastDate,
    };
  });
}

export function computeDashboardSummary(
  partiesWithBalances: PartyWithBalance[],
  entries: LedgerEntry[],
  assets: Asset[],
  todayIso: string
): DashboardSummary {
  let totalToReceive = 0;
  let totalToPay = 0;
  let receivablePartiesCount = 0;
  let payablePartiesCount = 0;

  for (const party of partiesWithBalances) {
    if (party.balance > 0) {
      totalToReceive += party.balance;
      receivablePartiesCount += 1;
    } else if (party.balance < 0) {
      totalToPay += Math.abs(party.balance);
      payablePartiesCount += 1;
    }
  }

  let todayIn = 0;
  let todayOut = 0;
  for (const entry of entries) {
    if (entry.entry_date !== todayIso) continue;
    if (entry.entry_type === 'PAYMENT_IN') {
      todayIn += entry.amount;
    } else if (entry.entry_type === 'PAYMENT_OUT') {
      todayOut += entry.amount;
    }
  }

  const totalAssetValue = roundCurrency(
    assets
      .filter((a) => a.status !== 'RETIRED')
      .reduce((sum, a) => sum + a.current_value, 0)
  );

  return {
    totalToReceive: roundCurrency(totalToReceive),
    totalToPay: roundCurrency(totalToPay),
    netPosition: roundCurrency(totalToReceive - totalToPay),
    todayIn: roundCurrency(todayIn),
    todayOut: roundCurrency(todayOut),
    totalAssetValue,
    activeAssetsCount: assets.filter((a) => a.status === 'ACTIVE').length,
    maintenanceAssetsCount: assets.filter((a) => a.status === 'MAINTENANCE')
      .length,
    receivablePartiesCount,
    payablePartiesCount,
  };
}

export function buildWhatsAppReminderUrl(
  party: Pick<Party, 'name' | 'phone'>,
  balance: number
): string | null {
  const digits = party.phone.replace(/\D/g, '');
  if (!digits || balance <= 0) return null;
  const phoneWithCountry = digits.length === 10 ? `91${digits}` : digits;
  const text = `Namaste ${party.name}, this is a gentle payment reminder for your pending nail factory balance of ${formatINR(balance)}. Thank you!`;
  return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(text)}`;
}

export function exportLedgerToCsv(
  partyName: string,
  openingBalance: number,
  rows: LedgerEntryWithBalance[]
): string {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    ['Party', 'Date', 'Type', 'Mode', 'Item / Details', 'Notes', 'Amount (INR)', 'Running Balance (INR)'].join(','),
    [
      escapeCell(partyName),
      '',
      'Opening Balance',
      '',
      '',
      '',
      '',
      escapeCell(openingBalance),
    ].join(','),
    ...rows.map((row) =>
      [
        escapeCell(partyName),
        escapeCell(row.entry_date),
        escapeCell(ENTRY_TYPE_META[row.entry_type].label),
        escapeCell(row.payment_mode),
        escapeCell(row.item_summary),
        escapeCell(row.notes),
        escapeCell(row.signed_delta >= 0 ? `+${row.amount}` : `-${row.amount}`),
        escapeCell(row.running_balance),
      ].join(',')
    ),
  ];

  return lines.join('\n');
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

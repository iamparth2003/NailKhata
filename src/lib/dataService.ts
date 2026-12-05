import type {
  Asset,
  AssetCategory,
  AssetStatus,
  Client,
  ClientDispatch,
  ClientPayment,
  EntryType,
  Expense,
  ExpenseCategory,
  Income,
  IncomeBillingType,
  LedgerEntry,
  MaintenanceLog,
  MaterialInward,
  MaterialPaymentStatus,
  Party,
  PartyType,
  PaymentMode,
} from '../types';
import {
  computeIncomeTotals,
  deriveMaterialPaymentStatus,
  resolveExpensePaidAmount,
  roundCurrency,
} from './ledger';
import { createEmptySnapshot, type FactorySnapshot } from './seedData';
import { supabase } from './supabase';

const DEMO_STORAGE_KEY = 'nailkhata_factory_snapshot_v2';

export interface NewPartyInput {
  name: string;
  phone: string;
  party_type: PartyType;
  city_or_address: string;
  gst_or_note: string;
  opening_balance: number;
}

export interface NewLedgerEntryInput {
  party_id: string;
  entry_type: EntryType;
  amount: number;
  payment_mode: PaymentMode;
  item_summary: string;
  notes: string;
  entry_date: string;
}

export interface NewAssetInput {
  name: string;
  category: AssetCategory;
  machine_code: string;
  purchase_date: string;
  purchase_cost: number;
  current_value: number;
  status: AssetStatus;
  assigned_operator: string;
  notes: string;
}

export interface NewMaintenanceLogInput {
  asset_id: string;
  description: string;
  cost: number;
  service_date: string;
  performed_by: string;
}

export interface NewMaterialInwardInput {
  party_id: string | null;
  material_name: string;
  weight_kg: number;
  gauge: string;
  coil_or_bag_count: number;
  dealer_name: string;
  dealer_contact: string;
  source_location: string;
  rate_per_kg: number;
  total_amount: number;
  paid_amount: number;
  payment_mode: PaymentMode;
  challan_or_vehicle: string;
  notes: string;
  inward_date: string;
  sync_to_ledger?: boolean;
}

export interface NewExpenseInput {
  expense_name: string;
  category: ExpenseCategory;
  amount: number;
  payment_status: MaterialPaymentStatus;
  paid_amount: number;
  payment_mode: PaymentMode;
  paid_to: string;
  notes: string;
  expense_date: string;
}

export interface NewIncomeInput {
  income_name: string;
  amount: number;
  billing_type: IncomeBillingType;
  gst_rate: number;
  payment_mode: PaymentMode;
  received_from: string;
  invoice_no: string;
  notes: string;
  income_date: string;
}

export interface NewClientInput {
  client_name: string;
  phone: string;
  city: string;
  default_box_price: number;
  notes: string;
}

export interface NewClientDispatchInput {
  client_id: string;
  material_description: string;
  box_count: number;
  box_price: number;
  billing_type: IncomeBillingType;
  gst_rate: number;
  dispatch_date: string;
  notes: string;
}

export interface NewClientPaymentInput {
  client_id: string;
  amount: number;
  billing_type: IncomeBillingType;
  payment_mode: PaymentMode;
  reference_no: string;
  payment_date: string;
  notes: string;
}

function readDemoSnapshot(): FactorySnapshot {
  const raw = localStorage.getItem(DEMO_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<FactorySnapshot>;
      const empty = createEmptySnapshot();
      return {
        parties: parsed.parties ?? empty.parties,
        entries: parsed.entries ?? empty.entries,
        assets: parsed.assets ?? empty.assets,
        maintenanceLogs: parsed.maintenanceLogs ?? empty.maintenanceLogs,
        materialInwards: parsed.materialInwards ?? empty.materialInwards,
        expenses: parsed.expenses ?? empty.expenses,
        incomes: parsed.incomes ?? empty.incomes,
        clients: parsed.clients ?? empty.clients,
        clientDispatches: parsed.clientDispatches ?? empty.clientDispatches,
        clientPayments: parsed.clientPayments ?? empty.clientPayments,
      };
    } catch {
      // Fallback to clean empty state if storage was corrupted
    }
  }
  const empty = createEmptySnapshot();
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(empty));
  return empty;
}

function writeDemoSnapshot(snapshot: FactorySnapshot): void {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(snapshot));
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function getSupabaseUserId(): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error('Please sign in to access your factory data.');
  }
  return data.user.id;
}

export async function loadFactorySnapshot(
  isDemoMode: boolean
): Promise<FactorySnapshot> {
  if (isDemoMode || !supabase) {
    return readDemoSnapshot();
  }

  const [
    partiesRes,
    entriesRes,
    assetsRes,
    logsRes,
    inwardsRes,
    expensesRes,
    incomesRes,
    clientsRes,
    dispatchesRes,
    clientPaymentsRes,
  ] = await Promise.all([
    supabase.from('parties').select('*').order('name', { ascending: true }),
    supabase
      .from('ledger_entries')
      .select('*')
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase.from('assets').select('*').order('created_at', { ascending: false }),
    supabase
      .from('maintenance_logs')
      .select('*')
      .order('service_date', { ascending: false }),
    supabase
      .from('material_inwards')
      .select('*')
      .order('inward_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('expenses')
      .select('*')
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('incomes')
      .select('*')
      .order('income_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('clients')
      .select('*')
      .order('client_name', { ascending: true }),
    supabase
      .from('client_dispatches')
      .select('*')
      .order('dispatch_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('client_payments')
      .select('*')
      .order('payment_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  if (partiesRes.error) throw partiesRes.error;
  if (entriesRes.error) throw entriesRes.error;
  if (assetsRes.error) throw assetsRes.error;
  if (logsRes.error) throw logsRes.error;
  if (inwardsRes.error) throw inwardsRes.error;
  if (expensesRes.error) throw expensesRes.error;
  if (incomesRes.error) throw incomesRes.error;
  if (clientsRes.error) throw clientsRes.error;
  if (dispatchesRes.error) throw dispatchesRes.error;
  if (clientPaymentsRes.error) throw clientPaymentsRes.error;

  return {
    parties: (partiesRes.data ?? []).map((p) => ({
      ...p,
      phone: p.phone ?? '',
      city_or_address: p.city_or_address ?? '',
      gst_or_note: p.gst_or_note ?? '',
      opening_balance: Number(p.opening_balance ?? 0),
    })),
    entries: (entriesRes.data ?? []).map((e) => ({
      ...e,
      amount: Number(e.amount),
      item_summary: e.item_summary ?? '',
      notes: e.notes ?? '',
    })),
    assets: (assetsRes.data ?? []).map((a) => ({
      ...a,
      machine_code: a.machine_code ?? '',
      purchase_date: a.purchase_date ?? '',
      purchase_cost: Number(a.purchase_cost ?? 0),
      current_value: Number(a.current_value ?? 0),
      assigned_operator: a.assigned_operator ?? '',
      notes: a.notes ?? '',
    })),
    maintenanceLogs: (logsRes.data ?? []).map((m) => ({
      ...m,
      cost: Number(m.cost ?? 0),
      performed_by: m.performed_by ?? '',
    })),
    materialInwards: (inwardsRes.data ?? []).map((mi) => ({
      ...mi,
      weight_kg: Number(mi.weight_kg ?? 0),
      coil_or_bag_count: Number(mi.coil_or_bag_count ?? 0),
      rate_per_kg: Number(mi.rate_per_kg ?? 0),
      total_amount: Number(mi.total_amount ?? 0),
      paid_amount: Number(mi.paid_amount ?? 0),
      gauge: mi.gauge ?? '',
      dealer_contact: mi.dealer_contact ?? '',
      source_location: mi.source_location ?? '',
      challan_or_vehicle: mi.challan_or_vehicle ?? '',
      notes: mi.notes ?? '',
    })),
    expenses: (expensesRes.data ?? []).map((ex) => ({
      ...ex,
      amount: Number(ex.amount ?? 0),
      paid_amount: Number(ex.paid_amount ?? 0),
      paid_to: ex.paid_to ?? '',
      notes: ex.notes ?? '',
    })),
    incomes: (incomesRes.data ?? []).map((inc) => ({
      ...inc,
      amount: Number(inc.amount ?? 0),
      gst_rate: Number(inc.gst_rate ?? 0),
      gst_amount: Number(inc.gst_amount ?? 0),
      total_amount: Number(inc.total_amount ?? 0),
      received_from: inc.received_from ?? '',
      invoice_no: inc.invoice_no ?? '',
      notes: inc.notes ?? '',
    })),
    clients: (clientsRes.data ?? []).map((c) => ({
      ...c,
      phone: c.phone ?? '',
      city: c.city ?? '',
      default_box_price: Number(c.default_box_price ?? 0),
      notes: c.notes ?? '',
    })),
    clientDispatches: (dispatchesRes.data ?? []).map((d) => ({
      ...d,
      box_count: Number(d.box_count ?? 0),
      box_price: Number(d.box_price ?? 0),
      gst_rate: Number(d.gst_rate ?? 0),
      gst_amount: Number(d.gst_amount ?? 0),
      total_amount: Number(d.total_amount ?? 0),
      notes: d.notes ?? '',
    })),
    clientPayments: (clientPaymentsRes.data ?? []).map((cp) => ({
      ...cp,
      amount: Number(cp.amount ?? 0),
      reference_no: cp.reference_no ?? '',
      notes: cp.notes ?? '',
    })),
  };
}

export async function createParty(
  input: NewPartyInput,
  isDemoMode: boolean
): Promise<Party> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const now = new Date().toISOString();
    const created: Party = {
      ...input,
      id: makeId(),
      created_at: now,
      updated_at: now,
    };
    snap.parties.push(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const { data, error } = await supabase
    .from('parties')
    .insert({ ...input, user_id })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    phone: data.phone ?? '',
    city_or_address: data.city_or_address ?? '',
    gst_or_note: data.gst_or_note ?? '',
    opening_balance: Number(data.opening_balance ?? 0),
  };
}

export async function updateParty(
  partyId: string,
  input: Partial<NewPartyInput>,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.parties.findIndex((p) => p.id === partyId);
    if (idx !== -1) {
      snap.parties[idx] = {
        ...snap.parties[idx],
        ...input,
        updated_at: new Date().toISOString(),
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('parties')
    .update(input)
    .eq('id', partyId);
  if (error) throw error;
}

export async function deleteParty(
  partyId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.parties = snap.parties.filter((p) => p.id !== partyId);
    snap.entries = snap.entries.filter((e) => e.party_id !== partyId);
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase.from('parties').delete().eq('id', partyId);
  if (error) throw error;
}

export async function createLedgerEntry(
  input: NewLedgerEntryInput,
  isDemoMode: boolean
): Promise<LedgerEntry> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const created: LedgerEntry = {
      ...input,
      id: makeId(),
      created_at: new Date().toISOString(),
    };
    snap.entries.unshift(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const { data, error } = await supabase
    .from('ledger_entries')
    .insert({ ...input, user_id })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    amount: Number(data.amount),
    item_summary: data.item_summary ?? '',
    notes: data.notes ?? '',
  };
}

export async function updateLedgerEntry(
  entryId: string,
  input: NewLedgerEntryInput,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.entries.findIndex((e) => e.id === entryId);
    if (idx !== -1) {
      snap.entries[idx] = {
        ...snap.entries[idx],
        ...input,
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('ledger_entries')
    .update(input)
    .eq('id', entryId);
  if (error) throw error;
}

export async function deleteLedgerEntry(
  entryId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.entries = snap.entries.filter((e) => e.id !== entryId);
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase
    .from('ledger_entries')
    .delete()
    .eq('id', entryId);
  if (error) throw error;
}

export async function createAsset(
  input: NewAssetInput,
  isDemoMode: boolean
): Promise<Asset> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const now = new Date().toISOString();
    const created: Asset = {
      ...input,
      id: makeId(),
      created_at: now,
      updated_at: now,
    };
    snap.assets.unshift(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const payload = {
    ...input,
    purchase_date: input.purchase_date || null,
    user_id,
  };
  const { data, error } = await supabase
    .from('assets')
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    machine_code: data.machine_code ?? '',
    purchase_date: data.purchase_date ?? '',
    purchase_cost: Number(data.purchase_cost ?? 0),
    current_value: Number(data.current_value ?? 0),
    assigned_operator: data.assigned_operator ?? '',
    notes: data.notes ?? '',
  };
}

export async function updateAsset(
  assetId: string,
  input: NewAssetInput,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.assets.findIndex((a) => a.id === assetId);
    if (idx !== -1) {
      snap.assets[idx] = {
        ...snap.assets[idx],
        ...input,
        updated_at: new Date().toISOString(),
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('assets')
    .update({
      ...input,
      purchase_date: input.purchase_date || null,
    })
    .eq('id', assetId);
  if (error) throw error;
}

export async function updateAssetStatus(
  assetId: string,
  status: AssetStatus,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.assets.findIndex((a) => a.id === assetId);
    if (idx !== -1) {
      snap.assets[idx] = {
        ...snap.assets[idx],
        status,
        updated_at: new Date().toISOString(),
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('assets')
    .update({ status })
    .eq('id', assetId);
  if (error) throw error;
}

export async function deleteAsset(
  assetId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.assets = snap.assets.filter((a) => a.id !== assetId);
    snap.maintenanceLogs = snap.maintenanceLogs.filter(
      (m) => m.asset_id !== assetId
    );
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase.from('assets').delete().eq('id', assetId);
  if (error) throw error;
}

export async function createMaintenanceLog(
  input: NewMaintenanceLogInput,
  isDemoMode: boolean
): Promise<MaintenanceLog> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const created: MaintenanceLog = {
      ...input,
      id: makeId(),
      created_at: new Date().toISOString(),
    };
    snap.maintenanceLogs.unshift(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const { data, error } = await supabase
    .from('maintenance_logs')
    .insert({ ...input, user_id })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    cost: Number(data.cost ?? 0),
    performed_by: data.performed_by ?? '',
  };
}

export async function updateMaintenanceLog(
  logId: string,
  input: NewMaintenanceLogInput,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.maintenanceLogs.findIndex((m) => m.id === logId);
    if (idx !== -1) {
      snap.maintenanceLogs[idx] = {
        ...snap.maintenanceLogs[idx],
        ...input,
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('maintenance_logs')
    .update(input)
    .eq('id', logId);
  if (error) throw error;
}

export async function deleteMaintenanceLog(
  logId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.maintenanceLogs = snap.maintenanceLogs.filter((m) => m.id !== logId);
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase
    .from('maintenance_logs')
    .delete()
    .eq('id', logId);
  if (error) throw error;
}

export function resetDemoSnapshot(): FactorySnapshot {
  const empty = createEmptySnapshot();
  writeDemoSnapshot(empty);
  return empty;
}

export async function createMaterialInward(
  input: NewMaterialInwardInput,
  isDemoMode: boolean
): Promise<MaterialInward> {
  const { sync_to_ledger, ...fields } = input;
  const payment_status = deriveMaterialPaymentStatus(
    fields.total_amount,
    fields.paid_amount
  );

  let resolvedPartyId = fields.party_id;

  // Optionally auto-link or create Supplier party + ledger entries
  if (sync_to_ledger) {
    const snapOrSupabaseParties = isDemoMode || !supabase
      ? readDemoSnapshot().parties
      : (await supabase.from('parties').select('*')).data ?? [];

    if (!resolvedPartyId) {
      const match = snapOrSupabaseParties.find(
        (p) =>
          p.name.trim().toLowerCase() ===
          fields.dealer_name.trim().toLowerCase()
      );
      if (match) {
        resolvedPartyId = match.id;
      } else {
        const createdParty = await createParty(
          {
            name: fields.dealer_name.trim(),
            phone: fields.dealer_contact.trim(),
            party_type: 'SUPPLIER',
            city_or_address: fields.source_location.trim(),
            gst_or_note: 'Auto-created from Material Inward',
            opening_balance: 0,
          },
          isDemoMode
        );
        resolvedPartyId = createdParty.id;
      }
    }
  }

  let created: MaterialInward;

  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    created = {
      ...fields,
      party_id: resolvedPartyId,
      payment_status,
      id: makeId(),
      created_at: new Date().toISOString(),
    };
    snap.materialInwards.unshift(created);
    writeDemoSnapshot(snap);
  } else {
    const user_id = await getSupabaseUserId();
    const { data, error } = await supabase
      .from('material_inwards')
      .insert({
        ...fields,
        party_id: resolvedPartyId,
        payment_status,
        user_id,
      })
      .select()
      .single();
    if (error) throw error;
    created = {
      ...data,
      weight_kg: Number(data.weight_kg ?? 0),
      coil_or_bag_count: Number(data.coil_or_bag_count ?? 0),
      rate_per_kg: Number(data.rate_per_kg ?? 0),
      total_amount: Number(data.total_amount ?? 0),
      paid_amount: Number(data.paid_amount ?? 0),
      gauge: data.gauge ?? '',
      dealer_contact: data.dealer_contact ?? '',
      source_location: data.source_location ?? '',
      challan_or_vehicle: data.challan_or_vehicle ?? '',
      notes: data.notes ?? '',
    };
  }

  if (sync_to_ledger && resolvedPartyId && fields.total_amount > 0) {
    const gaugeLabel = fields.gauge ? ` (${fields.gauge})` : '';
    await createLedgerEntry(
      {
        party_id: resolvedPartyId,
        entry_type: 'PURCHASE_CREDIT',
        amount: fields.total_amount,
        payment_mode: 'CREDIT',
        item_summary: `${fields.material_name}${gaugeLabel} - ${fields.weight_kg} kg`,
        notes: fields.challan_or_vehicle || fields.notes,
        entry_date: fields.inward_date,
      },
      isDemoMode
    );

    if (fields.paid_amount > 0) {
      await createLedgerEntry(
        {
          party_id: resolvedPartyId,
          entry_type: 'PAYMENT_OUT',
          amount: fields.paid_amount,
          payment_mode:
            fields.payment_mode === 'CREDIT' ? 'CASH' : fields.payment_mode,
          item_summary: `Paid on delivery: ${fields.material_name}`,
          notes: fields.challan_or_vehicle || '',
          entry_date: fields.inward_date,
        },
        isDemoMode
      );
    }
  }

  return created;
}

export async function updateMaterialInward(
  inwardId: string,
  input: NewMaterialInwardInput,
  isDemoMode: boolean
): Promise<void> {
  const { sync_to_ledger: _ignoreSync, ...fields } = input;
  const payment_status = deriveMaterialPaymentStatus(
    fields.total_amount,
    fields.paid_amount
  );

  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.materialInwards.findIndex((m) => m.id === inwardId);
    if (idx !== -1) {
      snap.materialInwards[idx] = {
        ...snap.materialInwards[idx],
        ...fields,
        payment_status,
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('material_inwards')
    .update({
      ...fields,
      payment_status,
    })
    .eq('id', inwardId);
  if (error) throw error;
}

export async function deleteMaterialInward(
  inwardId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.materialInwards = snap.materialInwards.filter(
      (m) => m.id !== inwardId
    );
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase
    .from('material_inwards')
    .delete()
    .eq('id', inwardId);
  if (error) throw error;
}

export async function createExpense(
  input: NewExpenseInput,
  isDemoMode: boolean
): Promise<Expense> {
  const cleanPaid = resolveExpensePaidAmount(
    input.payment_status,
    input.amount,
    input.paid_amount
  );
  const resolvedStatus = deriveMaterialPaymentStatus(input.amount, cleanPaid);

  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const created: Expense = {
      ...input,
      paid_amount: cleanPaid,
      payment_status: resolvedStatus,
      id: makeId(),
      created_at: new Date().toISOString(),
    };
    snap.expenses.unshift(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      ...input,
      paid_amount: cleanPaid,
      payment_status: resolvedStatus,
      user_id,
    })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    amount: Number(data.amount ?? 0),
    paid_amount: Number(data.paid_amount ?? 0),
    paid_to: data.paid_to ?? '',
    notes: data.notes ?? '',
  };
}

export async function updateExpense(
  expenseId: string,
  input: NewExpenseInput,
  isDemoMode: boolean
): Promise<void> {
  const cleanPaid = resolveExpensePaidAmount(
    input.payment_status,
    input.amount,
    input.paid_amount
  );
  const resolvedStatus = deriveMaterialPaymentStatus(input.amount, cleanPaid);

  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.expenses.findIndex((e) => e.id === expenseId);
    if (idx !== -1) {
      snap.expenses[idx] = {
        ...snap.expenses[idx],
        ...input,
        paid_amount: cleanPaid,
        payment_status: resolvedStatus,
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('expenses')
    .update({
      ...input,
      paid_amount: cleanPaid,
      payment_status: resolvedStatus,
    })
    .eq('id', expenseId);
  if (error) throw error;
}

export async function deleteExpense(
  expenseId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.expenses = snap.expenses.filter((e) => e.id !== expenseId);
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', expenseId);
  if (error) throw error;
}

export async function createIncome(
  input: NewIncomeInput,
  isDemoMode: boolean
): Promise<Income> {
  const totals = computeIncomeTotals(
    input.billing_type,
    input.amount,
    input.gst_rate
  );

  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const created: Income = {
      ...input,
      ...totals,
      id: makeId(),
      created_at: new Date().toISOString(),
    };
    snap.incomes.unshift(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const { data, error } = await supabase
    .from('incomes')
    .insert({
      ...input,
      ...totals,
      user_id,
    })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    amount: Number(data.amount ?? 0),
    gst_rate: Number(data.gst_rate ?? 0),
    gst_amount: Number(data.gst_amount ?? 0),
    total_amount: Number(data.total_amount ?? 0),
    received_from: data.received_from ?? '',
    invoice_no: data.invoice_no ?? '',
    notes: data.notes ?? '',
  };
}

export async function updateIncome(
  incomeId: string,
  input: NewIncomeInput,
  isDemoMode: boolean
): Promise<void> {
  const totals = computeIncomeTotals(
    input.billing_type,
    input.amount,
    input.gst_rate
  );

  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.incomes.findIndex((i) => i.id === incomeId);
    if (idx !== -1) {
      snap.incomes[idx] = {
        ...snap.incomes[idx],
        ...input,
        ...totals,
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('incomes')
    .update({
      ...input,
      ...totals,
    })
    .eq('id', incomeId);
  if (error) throw error;
}

export async function deleteIncome(
  incomeId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.incomes = snap.incomes.filter((i) => i.id !== incomeId);
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase
    .from('incomes')
    .delete()
    .eq('id', incomeId);
  if (error) throw error;
}

export async function createClientRecord(
  input: NewClientInput,
  isDemoMode: boolean
): Promise<Client> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const now = new Date().toISOString();
    const created: Client = {
      ...input,
      id: makeId(),
      created_at: now,
      updated_at: now,
    };
    snap.clients.push(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const { data, error } = await supabase
    .from('clients')
    .insert({ ...input, user_id })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    phone: data.phone ?? '',
    city: data.city ?? '',
    default_box_price: Number(data.default_box_price ?? 0),
    notes: data.notes ?? '',
  };
}

export async function updateClientRecord(
  clientId: string,
  input: NewClientInput,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.clients.findIndex((c) => c.id === clientId);
    if (idx !== -1) {
      snap.clients[idx] = {
        ...snap.clients[idx],
        ...input,
        updated_at: new Date().toISOString(),
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('clients')
    .update(input)
    .eq('id', clientId);
  if (error) throw error;
}

export async function deleteClientRecord(
  clientId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.clients = snap.clients.filter((c) => c.id !== clientId);
    snap.clientDispatches = snap.clientDispatches.filter(
      (d) => d.client_id !== clientId
    );
    snap.clientPayments = snap.clientPayments.filter(
      (p) => p.client_id !== clientId
    );
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase.from('clients').delete().eq('id', clientId);
  if (error) throw error;
}

export async function createClientDispatch(
  input: NewClientDispatchInput,
  isDemoMode: boolean
): Promise<ClientDispatch> {
  const baseAmount = roundCurrency(input.box_count * input.box_price);
  const totals = computeIncomeTotals(
    input.billing_type,
    baseAmount,
    input.gst_rate
  );

  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const created: ClientDispatch = {
      ...input,
      gst_rate: totals.gst_rate,
      gst_amount: totals.gst_amount,
      total_amount: totals.total_amount,
      id: makeId(),
      created_at: new Date().toISOString(),
    };
    snap.clientDispatches.unshift(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const { data, error } = await supabase
    .from('client_dispatches')
    .insert({
      ...input,
      gst_rate: totals.gst_rate,
      gst_amount: totals.gst_amount,
      total_amount: totals.total_amount,
      user_id,
    })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    box_count: Number(data.box_count ?? 0),
    box_price: Number(data.box_price ?? 0),
    gst_rate: Number(data.gst_rate ?? 0),
    gst_amount: Number(data.gst_amount ?? 0),
    total_amount: Number(data.total_amount ?? 0),
    notes: data.notes ?? '',
  };
}

export async function updateClientDispatch(
  dispatchId: string,
  input: NewClientDispatchInput,
  isDemoMode: boolean
): Promise<void> {
  const baseAmount = roundCurrency(input.box_count * input.box_price);
  const totals = computeIncomeTotals(
    input.billing_type,
    baseAmount,
    input.gst_rate
  );

  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.clientDispatches.findIndex((d) => d.id === dispatchId);
    if (idx !== -1) {
      snap.clientDispatches[idx] = {
        ...snap.clientDispatches[idx],
        ...input,
        gst_rate: totals.gst_rate,
        gst_amount: totals.gst_amount,
        total_amount: totals.total_amount,
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('client_dispatches')
    .update({
      ...input,
      gst_rate: totals.gst_rate,
      gst_amount: totals.gst_amount,
      total_amount: totals.total_amount,
    })
    .eq('id', dispatchId);
  if (error) throw error;
}

export async function deleteClientDispatch(
  dispatchId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.clientDispatches = snap.clientDispatches.filter(
      (d) => d.id !== dispatchId
    );
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase
    .from('client_dispatches')
    .delete()
    .eq('id', dispatchId);
  if (error) throw error;
}

export async function createClientPayment(
  input: NewClientPaymentInput,
  isDemoMode: boolean
): Promise<ClientPayment> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const created: ClientPayment = {
      ...input,
      id: makeId(),
      created_at: new Date().toISOString(),
    };
    snap.clientPayments.unshift(created);
    writeDemoSnapshot(snap);
    return created;
  }

  const user_id = await getSupabaseUserId();
  const { data, error } = await supabase
    .from('client_payments')
    .insert({ ...input, user_id })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    amount: Number(data.amount ?? 0),
    reference_no: data.reference_no ?? '',
    notes: data.notes ?? '',
  };
}

export async function updateClientPayment(
  paymentId: string,
  input: NewClientPaymentInput,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    const idx = snap.clientPayments.findIndex((p) => p.id === paymentId);
    if (idx !== -1) {
      snap.clientPayments[idx] = {
        ...snap.clientPayments[idx],
        ...input,
      };
      writeDemoSnapshot(snap);
    }
    return;
  }

  const { error } = await supabase
    .from('client_payments')
    .update(input)
    .eq('id', paymentId);
  if (error) throw error;
}

export async function deleteClientPayment(
  paymentId: string,
  isDemoMode: boolean
): Promise<void> {
  if (isDemoMode || !supabase) {
    const snap = readDemoSnapshot();
    snap.clientPayments = snap.clientPayments.filter(
      (p) => p.id !== paymentId
    );
    writeDemoSnapshot(snap);
    return;
  }

  const { error } = await supabase
    .from('client_payments')
    .delete()
    .eq('id', paymentId);
  if (error) throw error;
}

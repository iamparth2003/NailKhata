import { describe, expect, it } from 'vitest';
import type {
  Asset,
  Client,
  ClientDispatch,
  ClientPayment,
  Expense,
  Income,
  LedgerEntry,
  MaintenanceLog,
  MaterialInward,
  Party,
} from '../types';
import {
  attachAssetMaintenance,
  attachClientSummaries,
  attachPartyBalances,
  buildRunningLedger,
  buildWhatsAppReminderUrl,
  computeDashboardSummary,
  computeExpenseSummary,
  computeIncomeSummary,
  computeIncomeTotals,
  computeMaterialSummary,
  computePartyBalance,
  deriveMaterialPaymentStatus,
  exportLedgerToCsv,
  getEntrySignedDelta,
  resolveExpensePaidAmount,
} from './ledger';

describe('ledger balance calculations', () => {
  it('computes signed deltas accurately for all entry types', () => {
    expect(getEntrySignedDelta('SALE_CREDIT', 1000)).toBe(1000);
    expect(getEntrySignedDelta('PAYMENT_OUT', 500)).toBe(500);
    expect(getEntrySignedDelta('PAYMENT_IN', 400)).toBe(-400);
    expect(getEntrySignedDelta('PURCHASE_CREDIT', 1200)).toBe(-1200);
  });

  it('computes party balance from opening balance and entries', () => {
    const entries: Pick<LedgerEntry, 'entry_type' | 'amount'>[] = [
      { entry_type: 'SALE_CREDIT', amount: 42500.5 },
      { entry_type: 'PAYMENT_IN', amount: 25000.25 },
    ];
    expect(computePartyBalance(15000, entries)).toBe(32500.25);
  });

  it('builds chronological running balances regardless of input order', () => {
    const entries: LedgerEntry[] = [
      {
        id: 'e2',
        party_id: 'p1',
        entry_type: 'PAYMENT_IN',
        amount: 2000,
        payment_mode: 'UPI',
        item_summary: 'Part payment',
        notes: '',
        entry_date: '2026-12-03',
        created_at: '2026-12-03T10:00:00Z',
      },
      {
        id: 'e1',
        party_id: 'p1',
        entry_type: 'SALE_CREDIT',
        amount: 5000,
        payment_mode: 'CREDIT',
        item_summary: '2" Wire Nails',
        notes: '',
        entry_date: '2026-12-01',
        created_at: '2026-12-01T10:00:00Z',
      },
    ];

    const ledger = buildRunningLedger(1000, entries);
    expect(ledger.map((r) => r.id)).toEqual(['e1', 'e2']);
    expect(ledger[0].running_balance).toBe(6000);
    expect(ledger[1].running_balance).toBe(4000);
  });

  it('computes dashboard summary across receivables, payables, today cash, and active assets', () => {
    const parties: Party[] = [
      {
        id: 'p1',
        name: 'Buyer A',
        phone: '9825011223',
        party_type: 'BUYER',
        city_or_address: '',
        gst_or_note: '',
        opening_balance: 0,
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-01T00:00:00Z',
      },
      {
        id: 'p2',
        name: 'Wire Supplier B',
        phone: '9824099887',
        party_type: 'SUPPLIER',
        city_or_address: '',
        gst_or_note: '',
        opening_balance: 0,
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-01T00:00:00Z',
      },
    ];

    const entries: LedgerEntry[] = [
      {
        id: 'e1',
        party_id: 'p1',
        entry_type: 'SALE_CREDIT',
        amount: 20000,
        payment_mode: 'CREDIT',
        item_summary: '',
        notes: '',
        entry_date: '2026-12-05',
        created_at: '2026-12-05T08:00:00Z',
      },
      {
        id: 'e2',
        party_id: 'p1',
        entry_type: 'PAYMENT_IN',
        amount: 5000,
        payment_mode: 'CASH',
        item_summary: '',
        notes: '',
        entry_date: '2026-12-05',
        created_at: '2026-12-05T09:00:00Z',
      },
      {
        id: 'e3',
        party_id: 'p2',
        entry_type: 'PURCHASE_CREDIT',
        amount: 12000,
        payment_mode: 'CREDIT',
        item_summary: '',
        notes: '',
        entry_date: '2026-12-04',
        created_at: '2026-12-04T09:00:00Z',
      },
      {
        id: 'e4',
        party_id: 'p2',
        entry_type: 'PAYMENT_OUT',
        amount: 3000,
        payment_mode: 'UPI',
        item_summary: '',
        notes: '',
        entry_date: '2026-12-05',
        created_at: '2026-12-05T10:00:00Z',
      },
    ];

    const assets: Asset[] = [
      {
        id: 'a1',
        name: 'Nail Machine #1',
        category: 'NAIL_MACHINE',
        machine_code: 'NM-01',
        purchase_date: '2024-01-01',
        purchase_cost: 300000,
        current_value: 250000,
        status: 'ACTIVE',
        assigned_operator: 'Ramesh',
        notes: '',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
      {
        id: 'a2',
        name: 'Old Cutter',
        category: 'TOOL_DIE',
        machine_code: 'TD-01',
        purchase_date: '2020-01-01',
        purchase_cost: 20000,
        current_value: 5000,
        status: 'RETIRED',
        assigned_operator: '',
        notes: '',
        created_at: '2020-01-01T00:00:00Z',
        updated_at: '2020-01-01T00:00:00Z',
      },
    ];

    const partiesWithBal = attachPartyBalances(parties, entries);
    const summary = computeDashboardSummary(
      partiesWithBal,
      entries,
      assets,
      '2026-12-05'
    );

    expect(summary.totalToReceive).toBe(15000);
    expect(summary.totalToPay).toBe(9000);
    expect(summary.netPosition).toBe(6000);
    expect(summary.todayIn).toBe(5000);
    expect(summary.todayOut).toBe(3000);
    expect(summary.totalAssetValue).toBe(250000);
    expect(summary.activeAssetsCount).toBe(1);
  });

  it('aggregates maintenance costs per asset', () => {
    const assets: Asset[] = [
      {
        id: 'a1',
        name: 'Nail Machine #1',
        category: 'NAIL_MACHINE',
        machine_code: 'NM-01',
        purchase_date: '2024-01-01',
        purchase_cost: 300000,
        current_value: 250000,
        status: 'ACTIVE',
        assigned_operator: 'Ramesh',
        notes: '',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
    ];
    const logs: MaintenanceLog[] = [
      {
        id: 'm1',
        asset_id: 'a1',
        description: 'Die change',
        cost: 1500,
        service_date: '2026-12-01',
        performed_by: 'Mechanic',
        created_at: '2026-12-01T00:00:00Z',
      },
      {
        id: 'm2',
        asset_id: 'a1',
        description: 'Belt change',
        cost: 750,
        service_date: '2026-12-04',
        performed_by: 'Mechanic',
        created_at: '2026-12-04T00:00:00Z',
      },
    ];

    const enriched = attachAssetMaintenance(assets, logs);
    expect(enriched[0].total_maintenance_cost).toBe(2250);
    expect(enriched[0].maintenance_count).toBe(2);
    expect(enriched[0].last_service_date).toBe('2026-12-04');
  });

  it('formats WhatsApp reminder link and CSV export safely', () => {
    expect(
      buildWhatsAppReminderUrl({ name: 'Patel Hardware', phone: '9825011223' }, 15000)
    ).toContain('https://wa.me/919825011223?text=');
    expect(
      buildWhatsAppReminderUrl({ name: 'Patel Hardware', phone: '9825011223' }, -500)
    ).toBeNull();

    const csv = exportLedgerToCsv('Patel, "Co"', 1000, []);
    expect(csv).toContain('"Patel, ""Co""",,Opening Balance,,,,,1000');
  });

  it('derives material payment status and aggregates material inward totals', () => {
    expect(deriveMaterialPaymentStatus(5000, 5000)).toBe('PAID');
    expect(deriveMaterialPaymentStatus(5000, 2000)).toBe('PARTIAL');
    expect(deriveMaterialPaymentStatus(5000, 0)).toBe('UNPAID');

    const inwards: MaterialInward[] = [
      {
        id: 'm1',
        party_id: 'p1',
        material_name: 'MS Wire Coil',
        weight_kg: 1000,
        gauge: '10 SWG',
        coil_or_bag_count: 10,
        dealer_name: 'Bharat MS Wire Co.',
        dealer_contact: '9824099887',
        source_location: 'Bhavnagar',
        rate_per_kg: 65,
        total_amount: 65000,
        paid_amount: 40000,
        payment_mode: 'BANK',
        payment_status: 'PARTIAL',
        challan_or_vehicle: 'Challan #1',
        notes: '',
        inward_date: '2026-12-05',
        created_at: '2026-12-05T00:00:00Z',
      },
      {
        id: 'm2',
        party_id: null,
        material_name: 'Sawdust',
        weight_kg: 250,
        gauge: 'N/A',
        coil_or_bag_count: 5,
        dealer_name: 'Timber Mill',
        dealer_contact: '9898122334',
        source_location: 'Shapar',
        rate_per_kg: 14,
        total_amount: 3500,
        paid_amount: 3500,
        payment_mode: 'CASH',
        payment_status: 'PAID',
        challan_or_vehicle: '',
        notes: '',
        inward_date: '2026-12-04',
        created_at: '2026-12-04T00:00:00Z',
      },
    ];

    const matSummary = computeMaterialSummary(inwards);
    expect(matSummary.totalEntries).toBe(2);
    expect(matSummary.totalKg).toBe(1250);
    expect(matSummary.totalBillAmount).toBe(68500);
    expect(matSummary.totalPaid).toBe(43500);
    expect(matSummary.totalPending).toBe(25000);
  });

  it('resolves paid/unpaid/partial expense amounts and aggregates summary', () => {
    expect(resolveExpensePaidAmount('PAID', 10000, 0)).toBe(10000);
    expect(resolveExpensePaidAmount('UNPAID', 10000, 5000)).toBe(0);
    expect(resolveExpensePaidAmount('PARTIAL', 10000, 4200)).toBe(4200);
    expect(resolveExpensePaidAmount('PARTIAL', 10000, 15000)).toBe(10000);

    const expenses: Expense[] = [
      {
        id: 'ex1',
        expense_name: 'Electricity Bill',
        category: 'ELECTRICITY',
        amount: 28500,
        payment_status: 'PARTIAL',
        paid_amount: 15000,
        payment_mode: 'BANK',
        paid_to: 'PGVCL',
        notes: '',
        expense_date: '2026-12-03',
        created_at: '2026-12-03T00:00:00Z',
      },
      {
        id: 'ex2',
        expense_name: 'Gunny Bags',
        category: 'PACKAGING',
        amount: 6400,
        payment_status: 'UNPAID',
        paid_amount: 0,
        payment_mode: 'CREDIT',
        paid_to: 'Shree Packaging',
        notes: '',
        expense_date: '2026-12-04',
        created_at: '2026-12-04T00:00:00Z',
      },
    ];

    const summary = computeExpenseSummary(expenses);
    expect(summary.totalCount).toBe(2);
    expect(summary.totalAmount).toBe(34900);
    expect(summary.totalPaid).toBe(15000);
    expect(summary.totalPending).toBe(19900);
    expect(summary.unpaidOrPartialCount).toBe(2);
  });

  it('computes With GST and Without GST (Cash) income totals accurately', () => {
    expect(computeIncomeTotals('WITH_GST', 50000, 18)).toEqual({
      amount: 50000,
      gst_rate: 18,
      gst_amount: 9000,
      total_amount: 59000,
    });
    expect(computeIncomeTotals('WITHOUT_GST', 14500, 18)).toEqual({
      amount: 14500,
      gst_rate: 0,
      gst_amount: 0,
      total_amount: 14500,
    });

    const incomes: Income[] = [
      {
        id: 'i1',
        income_name: 'Nail Sales GST',
        amount: 50000,
        billing_type: 'WITH_GST',
        gst_rate: 18,
        gst_amount: 9000,
        total_amount: 59000,
        payment_mode: 'BANK',
        received_from: 'Buyer A',
        invoice_no: 'GST-1',
        notes: '',
        income_date: '2026-12-04',
        created_at: '2026-12-04T00:00:00Z',
      },
      {
        id: 'i2',
        income_name: 'Counter Cash Sale',
        amount: 14500,
        billing_type: 'WITHOUT_GST',
        gst_rate: 0,
        gst_amount: 0,
        total_amount: 14500,
        payment_mode: 'CASH',
        received_from: 'Counter',
        invoice_no: '',
        notes: '',
        income_date: '2026-12-05',
        created_at: '2026-12-05T00:00:00Z',
      },
    ];

    const summary = computeIncomeSummary(incomes);
    expect(summary.totalCount).toBe(2);
    expect(summary.totalAll).toBe(73500);
    expect(summary.totalWithGst).toBe(59000);
    expect(summary.totalGstCollected).toBe(9000);
    expect(summary.totalWithoutGst).toBe(14500);
  });

  it('summarizes client boxes sent, dynamic box pricing, and mixed GST/Cash payments', () => {
    const clients: Client[] = [
      {
        id: 'c1',
        client_name: 'Patel Hardware',
        phone: '9825011223',
        city: 'Rajkot',
        default_box_price: 1650,
        notes: '',
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-01T00:00:00Z',
      },
    ];

    const dispatches: ClientDispatch[] = [
      {
        id: 'd1',
        client_id: 'c1',
        material_description: '2.5" Wire Nails (Box)',
        box_count: 20,
        box_price: 1650,
        billing_type: 'WITH_GST',
        gst_rate: 18,
        gst_amount: 5940,
        total_amount: 38940,
        dispatch_date: '2026-12-02',
        notes: '',
        created_at: '2026-12-02T00:00:00Z',
      },
      {
        id: 'd2',
        client_id: 'c1',
        material_description: '3" Wire Nails (Box)',
        box_count: 10,
        box_price: 1700,
        billing_type: 'WITHOUT_GST',
        gst_rate: 0,
        gst_amount: 0,
        total_amount: 17000,
        dispatch_date: '2026-12-04',
        notes: '',
        created_at: '2026-12-04T00:00:00Z',
      },
    ];

    const payments: ClientPayment[] = [
      {
        id: 'cp1',
        client_id: 'c1',
        amount: 25000,
        billing_type: 'WITH_GST',
        payment_mode: 'BANK',
        reference_no: 'NEFT-1',
        payment_date: '2026-12-03',
        notes: '',
        created_at: '2026-12-03T00:00:00Z',
      },
      {
        id: 'cp2',
        client_id: 'c1',
        amount: 10000,
        billing_type: 'WITHOUT_GST',
        payment_mode: 'CASH',
        reference_no: 'Cash-2',
        payment_date: '2026-12-05',
        notes: '',
        created_at: '2026-12-05T00:00:00Z',
      },
    ];

    const summarized = attachClientSummaries(clients, dispatches, payments);
    expect(summarized[0].total_boxes_sent).toBe(30);
    expect(summarized[0].total_billed).toBe(55940);
    expect(summarized[0].total_received_gst).toBe(25000);
    expect(summarized[0].total_received_cash).toBe(10000);
    expect(summarized[0].total_received).toBe(35000);
    expect(summarized[0].pending_balance).toBe(20940);
  });
});

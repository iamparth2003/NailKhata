export type PartyType = 'BUYER' | 'SUPPLIER' | 'WORKER' | 'VENDOR';

export type EntryType =
  | 'SALE_CREDIT'
  | 'PAYMENT_IN'
  | 'PURCHASE_CREDIT'
  | 'PAYMENT_OUT';

export type PaymentMode = 'CASH' | 'UPI' | 'BANK' | 'CHEQUE' | 'CREDIT';

export type AssetCategory =
  | 'NAIL_MACHINE'
  | 'WIRE_DRAWING'
  | 'POLISHING'
  | 'TOOL_DIE'
  | 'VEHICLE'
  | 'WEIGHING_OTHER';

export type AssetStatus = 'ACTIVE' | 'MAINTENANCE' | 'IDLE' | 'RETIRED';

export type MaterialPaymentStatus = 'PAID' | 'PARTIAL' | 'UNPAID';

export type ExpenseCategory =
  | 'ELECTRICITY'
  | 'LABOR'
  | 'CONSUMABLES'
  | 'TRANSPORT'
  | 'PACKAGING'
  | 'RENT_OTHER';

export interface Expense {
  id: string;
  expense_name: string;
  category: ExpenseCategory;
  amount: number;
  payment_status: MaterialPaymentStatus;
  paid_amount: number;
  payment_mode: PaymentMode;
  paid_to: string;
  notes: string;
  expense_date: string;
  created_at: string;
}

export type IncomeBillingType = 'WITH_GST' | 'WITHOUT_GST';

export interface Income {
  id: string;
  income_name: string;
  amount: number;
  billing_type: IncomeBillingType;
  gst_rate: number;
  gst_amount: number;
  total_amount: number;
  payment_mode: PaymentMode;
  received_from: string;
  invoice_no: string;
  notes: string;
  income_date: string;
  created_at: string;
}

export interface Client {
  id: string;
  client_name: string;
  phone: string;
  city: string;
  default_box_price: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ClientDispatch {
  id: string;
  client_id: string;
  material_description: string;
  box_count: number;
  box_price: number;
  billing_type: IncomeBillingType;
  gst_rate: number;
  gst_amount: number;
  total_amount: number;
  dispatch_date: string;
  notes: string;
  created_at: string;
}

export interface ClientPayment {
  id: string;
  client_id: string;
  amount: number;
  billing_type: IncomeBillingType;
  payment_mode: PaymentMode;
  reference_no: string;
  payment_date: string;
  notes: string;
  created_at: string;
}

export interface ClientWithSummary extends Client {
  total_boxes_sent: number;
  total_billed: number;
  total_received_gst: number;
  total_received_cash: number;
  total_received: number;
  pending_balance: number;
  dispatch_count: number;
  payment_count: number;
}

export interface MaterialInward {
  id: string;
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
  payment_status: MaterialPaymentStatus;
  challan_or_vehicle: string;
  notes: string;
  inward_date: string;
  created_at: string;
}

export interface Party {
  id: string;
  name: string;
  phone: string;
  party_type: PartyType;
  city_or_address: string;
  gst_or_note: string;
  /** Positive = To Receive from party; Negative = To Pay to party */
  opening_balance: number;
  created_at: string;
  updated_at: string;
}

export interface LedgerEntry {
  id: string;
  party_id: string;
  entry_type: EntryType;
  amount: number;
  payment_mode: PaymentMode;
  item_summary: string;
  notes: string;
  entry_date: string;
  created_at: string;
}

export interface PartyWithBalance extends Party {
  balance: number;
  entry_count: number;
  last_entry_date: string | null;
}

export interface LedgerEntryWithBalance extends LedgerEntry {
  signed_delta: number;
  running_balance: number;
}

export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  machine_code: string;
  purchase_date: string;
  purchase_cost: number;
  current_value: number;
  status: AssetStatus;
  assigned_operator: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceLog {
  id: string;
  asset_id: string;
  description: string;
  cost: number;
  service_date: string;
  performed_by: string;
  created_at: string;
}

export interface AssetWithMaintenance extends Asset {
  total_maintenance_cost: number;
  maintenance_count: number;
  last_service_date: string | null;
}

export interface DashboardSummary {
  totalToReceive: number;
  totalToPay: number;
  netPosition: number;
  todayIn: number;
  todayOut: number;
  totalAssetValue: number;
  activeAssetsCount: number;
  maintenanceAssetsCount: number;
  receivablePartiesCount: number;
  payablePartiesCount: number;
}

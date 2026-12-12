export type CustomerType = "CUSTOMER" | "SUPPLIER";

export type TransactionType = "GAVE" | "GOT";

export interface BusinessRecord {
  id: string;
  name: string;
  createdAt: string;
}

export interface TransactionRecord {
  id: string;
  customerId: string;
  type: TransactionType;
  /** Stored as string or number representing exact decimal currency value */
  amount: string;
  date: string; // ISO date string YYYY-MM-DD or ISO timestamp
  note: string;
  createdAt: string;
}

export interface CustomerRecord {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  type: CustomerType;
  /** netBalance = sum(GAVE) - sum(GOT). >0 => You Will Get (Green), <0 => You Will Give (Red) */
  netBalance: string;
  lastTransactionAt: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  totalYouWillGet: number;
  totalYouWillGive: number;
  netBalance: number;
  totalContacts: number;
}

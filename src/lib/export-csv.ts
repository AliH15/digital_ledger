import type { BackupCsvRow } from "@/lib/actions/ledger";

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, " ");
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function downloadLedgerBackupCsv(params: {
  businessName: string;
  rows: BackupCsvRow[];
}) {
  const headers = [
    "Business Name",
    "Contact Name",
    "Phone Number",
    "Account Type",
    "Contact Net Balance",
    "Transaction Date",
    "Entry Type",
    "Amount",
    "Note",
  ];

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...params.rows.map((row) =>
      [
        params.businessName,
        row.customerName,
        row.phone,
        row.customerType,
        row.customerNetBalance,
        row.transactionDate,
        row.transactionType,
        row.amount,
        row.note,
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];

  // UTF-8 BOM ensures Excel opens Unicode characters cleanly
  const csvContent = `\uFEFF${lines.join("\r\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const safeBiz = params.businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeBiz || "khataflow"}-backup-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

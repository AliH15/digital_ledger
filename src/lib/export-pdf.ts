import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatCurrency, formatDate, toNumericAmount } from "@/lib/format";
import type { CustomerRecord, TransactionRecord } from "@/types/khata";

export function downloadCustomerStatementPdf(params: {
  businessName: string;
  customer: CustomerRecord;
  transactions: TransactionRecord[];
}) {
  const { businessName, customer, transactions } = params;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Brand Header Banner
  doc.setFillColor(16, 185, 129); // Emerald #10B981
  doc.rect(0, 0, 210, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(businessName || "KhataFlow Ledger", 14, 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("KhataFlow — Account Statement", 14, 21);
  doc.text(`Generated: ${formatDate(new Date())}`, 196, 21, { align: "right" });

  // Customer Details Block
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Account Details", 14, 39);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Name: ${customer.name}`, 14, 46);
  doc.text(`Phone: ${customer.phone}`, 14, 52);
  doc.text(
    `Type: ${customer.type === "CUSTOMER" ? "Customer" : "Supplier"}`,
    14,
    58
  );

  // Totals & Net Balance Box
  const totals = transactions.reduce(
    (acc, tx) => {
      const amt = toNumericAmount(tx.amount);
      if (tx.type === "GAVE") acc.gave += amt;
      else acc.got += amt;
      return acc;
    },
    { gave: 0, got: 0 }
  );

  const balance = toNumericAmount(customer.netBalance);
  const balanceLabel =
    balance > 0
      ? "Net You Will Get (Jama)"
      : balance < 0
      ? "Net You Will Give (Udhaar)"
      : "Account Settled";

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(118, 35, 78, 27, 2, 2, "FD");

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Total Gave: ${formatCurrency(totals.gave)}`, 123, 42);
  doc.text(`Total Got: ${formatCurrency(totals.got)}`, 123, 48);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  if (balance > 0) doc.setTextColor(16, 185, 129);
  else if (balance < 0) doc.setTextColor(239, 68, 68);
  else doc.setTextColor(51, 65, 85);

  doc.text(`${balanceLabel}: ${formatCurrency(balance)}`, 123, 56);

  // Itemized Ledger Table (chronological oldest -> newest or newest -> oldest; show date, note, gave, got)
  const rows = transactions.map((tx) => [
    formatDate(tx.date),
    tx.note || (tx.type === "GAVE" ? "Udhaar given" : "Payment received"),
    tx.type === "GAVE" ? formatCurrency(tx.amount) : "-",
    tx.type === "GOT" ? formatCurrency(tx.amount) : "-",
  ]);

  autoTable(doc, {
    startY: 68,
    head: [["Date", "Note / Particulars", "You Gave (Udhaar)", "You Got (Jama)"]],
    body:
      rows.length > 0
        ? rows
        : [["—", "No transactions recorded yet", "—", "—"]],
    styles: {
      fontSize: 9,
      cellPadding: 3.5,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 32 },
      1: { cellWidth: "auto" },
      2: { halign: "right", cellWidth: 38, textColor: [239, 68, 68] },
      3: { halign: "right", cellWidth: 38, textColor: [16, 185, 129] },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const safeName = customer.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`${safeName || "customer"}-statement-${dateStamp}.pdf`);
}

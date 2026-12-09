/**
 * Formatting and WhatsApp reminder utilities for KhataFlow.
 */

export function toNumericAmount(value: string | number): number {
  const parsed = typeof value === "number" ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCurrency(value: string | number): string {
  const numeric = Math.abs(toNumericAmount(value));
  return `Rs. ${numeric.toLocaleString("en-US", {
    minimumFractionDigits: numeric % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatSignedBalance(value: string | number): string {
  const numeric = toNumericAmount(value);
  if (numeric === 0) return "Rs. 0";
  const formatted = formatCurrency(numeric);
  return numeric > 0 ? `+${formatted}` : `-${formatted}`;
}

export function formatDate(dateInput: string | Date | null): string {
  if (!dateInput) return "No transactions";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatInputDate(dateInput?: string | Date | null): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

/**
 * Strips non-digit characters (keeping leading country code digits) for wa.me links.
 */
export function sanitizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  // If local 03xx number (Pakistan style 11 digits starting with 0), convert leading 0 to 92
  if (digits.length === 11 && digits.startsWith("0")) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppReminderUrl(params: {
  phone: string;
  customerName: string;
  netBalance: string | number;
  businessName?: string;
}): string {
  const cleanPhone = sanitizePhoneForWhatsApp(params.phone);
  const balance = toNumericAmount(params.netBalance);
  const sender = params.businessName?.trim() || "KhataFlow Ledger";

  let message: string;
  if (balance > 0) {
    message = `Assalam-o-Alaikum ${params.customerName}, this is a friendly payment reminder from ${sender}. Your pending balance is ${formatCurrency(balance)}. Please settle at your earliest convenience. Thank you!`;
  } else if (balance < 0) {
    message = `Assalam-o-Alaikum ${params.customerName}, ledger update from ${sender}: our payable balance towards you is ${formatCurrency(balance)}. Thank you for your continued business!`;
  } else {
    message = `Assalam-o-Alaikum ${params.customerName}, your account with ${sender} is currently settled (Balance: Rs. 0). Thank you!`;
  }

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "KF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

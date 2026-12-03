export function formatRupiah(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = Math.abs(safeAmount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return safeAmount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function calculateTax(subtotal: number, taxRate = 0.1): number {
  return Math.round(subtotal * taxRate);
}

export function generateOrderCode(source: 'QR_SELF_ORDER' | 'POS_CASHIER', sequence: number): string {
  const prefix = source === 'QR_SELF_ORDER' ? '#QR' : '#POS';
  const padded = String(sequence).padStart(3, '0');
  return `${prefix}-${padded}`;
}
/** VAT 8% cộng thêm khi thanh toán (đơn món và tiền phòng). */
export const VAT_RATE = 0.08

export function vatOf(amount: number) {
  return Math.round(amount * VAT_RATE)
}

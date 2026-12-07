/** Keep customer-facing validation; never expose transport or parser details. */
export function requestMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback
  const message = error.message.trim()
  if (/^(Vui lòng |Ngày trả phòng phải |Không tìm thấy hạng phòng đã chọn\.$)/u.test(message)) {
    return message
  }
  return fallback
}
import { apiRequest } from "./api"

// shortcut: backend chưa có cột giờ đến/số khách/bàn (Việc 14), nên ghi kèm vào cuối ghi chú; bỏ khi backend lưu được.
const BOOKING_DETAILS = /\n?\[CP:(\{[^\n]*\})\]\s*$/

type BookingDetails = {
  arrivalAt?: string | undefined
  guestCount?: number | undefined
  tableNumber?: string | undefined
  customerType?: "BOOKED" | "WALK_IN" | undefined
}

export function noteWithBookingDetails(note: string | undefined, details: BookingDetails) {
  return `${note?.trim() ?? ""}\n[CP:${JSON.stringify(details)}]`.trimStart()
}

/** Tách phần chi tiết đặt bàn đã ghi kèm khỏi ghi chú của khách. */
export function splitBookingDetails(note: string | null | undefined): { note: string | null; details: BookingDetails } {
  const match = note?.match(BOOKING_DETAILS)
  if (!note || !match) return { note: note ?? null, details: {} }
  try {
    return { note: note.slice(0, match.index).trim() || null, details: JSON.parse(match[1] ?? "") }
  } catch {
    return { note, details: {} }
  }
}

/**
 * Backend hiện chỉ lưu tên, SĐT, email, ghi chú; các trường còn lại được gửi sẵn
 * (bị bỏ qua cho tới khi backend thêm cột cùng tên).
 */
export interface CreateTableBookingPayload {
  customerName: string
  customerPhone: string
  customerEmail?: string
  note?: string
  /** Thời điểm khách đến, ISO có múi giờ +07:00. */
  arrivalAt?: string
  guestCount?: number
  /** BOOKED: khách đặt trước qua website; WALK_IN: khách đến quán không đặt trước. */
  customerType?: "BOOKED" | "WALK_IN"
  tableNumber?: string
}

export interface CreateReviewPayload {
  customerName: string
  customerPhone: string
  customerEmail?: string
  rating: number
  note?: string
}

type CreatedRequest = {
  id?: string | number
}

export function createTableBookingRequest(payload: CreateTableBookingPayload) {
  return apiRequest<CreatedRequest>("/api/v1/table-booking-requests", {
    method: "POST",
    body: JSON.stringify({
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail || undefined,
      note: noteWithBookingDetails(payload.note, {
        arrivalAt: payload.arrivalAt,
        guestCount: payload.guestCount,
        tableNumber: payload.tableNumber,
        customerType: payload.customerType ?? "BOOKED",
      }),
      arrivalAt: payload.arrivalAt,
      guestCount: payload.guestCount,
      customerType: payload.customerType ?? "BOOKED",
      tableNumber: payload.tableNumber,
    }),
  })
}

export function createReview(payload: CreateReviewPayload) {
  return apiRequest<CreatedRequest>("/api/v1/reviews", {
    method: "POST",
    body: JSON.stringify({
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail || undefined,
      rating: payload.rating,
      note: payload.note || undefined,
    }),
  })
}

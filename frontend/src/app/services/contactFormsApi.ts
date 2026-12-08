import { apiRequest } from "./api"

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
      note: payload.note || undefined,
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

import { apiRequest } from "@/app/services/api"

export type RoomStayPaymentMethod = "CASH" | "CARD" | "BANK_TRANSFER"

export type RoomStayRecord = {
  id: string | number
  roomId: string | number
  bookingRequestId: string | number | null
  walkInVisitId: string | number | null
  room?: {
    id?: string | number
    code?: string | null
    name?: string | null
  } | null
  checkInAt: string
  checkOutAt: string | null
  roomPrice: string | number
  /** Tiền phòng sau khi trừ ưu đãi, chưa gồm VAT. */
  totalAmount: string | number
  /** Chỉ có khi backend đã hỗ trợ ưu đãi cho lượt lưu trú (kể cả khi bằng 0). */
  discountAmount?: string | number
  paymentStatus: "PAID" | "UNPAID" | string
  paymentMethod: RoomStayPaymentMethod | null
  status: "CHECKED_IN" | "CHECKED_OUT" | string
  paidAt: string | null
  createdAt: string
}

export function getRoomStays() {
  return apiRequest<RoomStayRecord[]>("/api/v1/room-stays")
}

/** Thông tin CCCD nhập lúc nhận phòng; dateOfBirth dạng YYYY-MM-DD. */
export type CheckInIdentity = { identityNumber: string; dateOfBirth: string }

export type CheckInRoomStayPayload = CheckInIdentity & (
  | { roomId: string; bookingRequestId: string }
  | { roomId: string; walkInVisitId: string }
)

export function checkInRoomStay(payload: CheckInRoomStayPayload) {
  return apiRequest<RoomStayRecord>("/api/v1/room-stays", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function checkOutRoomStay(
  id: string | number,
  paymentMethod: RoomStayPaymentMethod,
  promotionId?: string,
) {
  return apiRequest<RoomStayRecord>(
    `/api/v1/room-stays/${encodeURIComponent(String(id))}/checkout`,
    {
      method: "POST",
      body: JSON.stringify(promotionId ? { paymentMethod, promotionId } : { paymentMethod }),
    },
  )
}

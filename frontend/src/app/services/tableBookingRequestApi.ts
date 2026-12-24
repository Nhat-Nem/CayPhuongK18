// @ts-nocheck -- imported legacy code written for looser compiler settings
import { apiRequest, apiRequestAll } from "@/app/services/api"
import { splitBookingDetails } from "@/app/services/contactFormsApi"
import { vietnamDate } from "@/app/utils/vietnamDate"

export type TableBookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SERVING"
  | "COMPLETED"
  | "CANCELLED"

/** Dữ liệu backend đang lưu cho yêu cầu đặt bàn. */
export interface TableBookingRequestRecord {
  id: string
  customerName: string
  customerPhone: string
  customerEmail: string | null
  note: string | null
  status: TableBookingStatus
  createdAt: string
  updatedAt?: string
  // Các trường dưới đây backend chưa lưu: frontend đã gửi sẵn, có dữ liệu khi backend thêm cột cùng tên.
  arrivalAt: string | null
  guestCount: number | null
  tableNumber: string | null
  customerType: "BOOKED" | "WALK_IN"
}

type BackendTableBookingRequest = {
  id?: string | number
  customerName?: string
  customerPhone?: string
  customerEmail?: string | null
  note?: string | null
  status?: string
  createdAt?: string
  updatedAt?: string
  arrivalAt?: string | null
  guestCount?: number | string | null
  tableNumber?: string | null
  customerType?: string | null
  arrival_at?: string | null
  guest_count?: number | string | null
  table_number?: string | null
  customer_type?: string | null
  // Hỗ trợ dữ liệu snake_case nếu backend đổi serializer, không thay đổi payload/API.
  customer_name?: string
  customer_phone?: string
  customer_email?: string | null
  created_at?: string
  updated_at?: string
}

function normalizeRecord(row: BackendTableBookingRequest): TableBookingRequestRecord {
  // Trường backend trả về được ưu tiên; phần ghi kèm trong ghi chú chỉ dùng khi backend chưa lưu.
  const { note, details } = splitBookingDetails(row.note)
  row = {
    ...row,
    note,
    arrivalAt: row.arrivalAt ?? row.arrival_at ?? details.arrivalAt,
    guestCount: row.guestCount ?? row.guest_count ?? details.guestCount,
    tableNumber: row.tableNumber ?? row.table_number ?? details.tableNumber,
    customerType: row.customerType ?? row.customer_type ?? details.customerType,
  }
  return {
    id: String(row.id ?? ""),
    customerName: String(row.customerName ?? row.customer_name ?? ""),
    customerPhone: String(row.customerPhone ?? row.customer_phone ?? ""),
    customerEmail: row.customerEmail ?? row.customer_email ?? null,
    note: row.note ?? null,
    status: normalizeStatus(row.status),
    createdAt: String(row.createdAt ?? row.created_at ?? ""),
    updatedAt: row.updatedAt ?? row.updated_at,
    arrivalAt: row.arrivalAt ?? row.arrival_at ?? null,
    guestCount: row.guestCount ?? row.guest_count ? Number(row.guestCount ?? row.guest_count) : null,
    tableNumber: row.tableNumber ?? row.table_number ?? null,
    customerType: String(row.customerType ?? row.customer_type ?? "").toUpperCase() === "WALK_IN" ? "WALK_IN" : "BOOKED",
  }
}

function normalizeStatus(value?: string): TableBookingStatus {
  const normalized = String(value ?? "PENDING").trim().toUpperCase()
  if (normalized === "CONFIRMED") return "CONFIRMED"
  if (normalized === "SERVING") return "SERVING"
  if (normalized === "COMPLETED") return "COMPLETED"
  if (normalized === "CANCELLED" || normalized === "CANCELED") return "CANCELLED"
  return "PENDING"
}

/** GET /api/v1/table-booking-requests — backend trả danh sách mới nhất trước. */
export async function getTableBookingRequests(): Promise<TableBookingRequestRecord[]> {
  const rows = await apiRequestAll<BackendTableBookingRequest>("/api/v1/table-booking-requests")
  return rows.map(normalizeRecord)
}

/** Ngày khách đến; yêu cầu cũ chưa có thời gian đến thì tính theo lúc gửi. */
export function visitDate(request: TableBookingRequestRecord) {
  return request.arrivalAt ?? request.createdAt
}

/**
 * Các bàn đã có khách trong một ngày (YYYY-MM-DD). Khách đang ngồi luôn giữ bàn trong hôm nay.
 * shortcut: tính theo cả ngày, không theo giờ; khi quán cần xếp một bàn cho cả trưa và tối thì so thêm giờ đến.
 */
export function busyTablesOn(requests: TableBookingRequestRecord[], day: string, today = vietnamDate()) {
  return new Set(
    requests
      .filter((request) => request.tableNumber && (
        request.status === "SERVING"
          ? day === today
          : request.status === "CONFIRMED" && vietnamDate(visitDate(request)) === day
      ))
      .map((request) => request.tableNumber as string),
  )
}

/** Khi xác nhận hoặc nhận khách tại bàn thì gửi kèm số bàn đã xếp. */
export async function updateTableBookingRequestStatus(
  id: string,
  status: TableBookingStatus,
  tableNumber?: string,
): Promise<TableBookingRequestRecord> {
  const response = await apiRequest<BackendTableBookingRequest>(
    `/api/v1/table-booking-requests/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status, tableNumber }),
    },
  )

  return normalizeRecord(response)
}

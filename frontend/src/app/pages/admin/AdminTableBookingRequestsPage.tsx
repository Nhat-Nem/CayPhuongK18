import { adminMessage } from "@/app/components/admin/adminMessage"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import AdminFormModal from "@/app/components/admin/AdminFormModal"
import AdminPagination, { usePagination } from "@/app/components/admin/AdminPagination"
import AdminRoomLayout from "@/app/components/admin/AdminRoomLayout"
import CallCustomerLink from "@/app/components/admin/CallCustomerLink"
import { createTableBookingRequest } from "@/app/services/contactFormsApi"
import {
  busyTablesOn,
  getTableBookingRequests,
  updateTableBookingRequestStatus,
  visitDate,
  type TableBookingStatus,
  type TableBookingRequestRecord,
} from "@/app/services/tableBookingRequestApi"
import { vietnamDate } from "@/app/utils/vietnamDate"

function formatDateTime(value: string) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date)
}

/** Thư xác nhận soạn sẵn; nhân viên mở bằng ứng dụng mail của máy rồi bấm gửi. */
function confirmationMailto(request: TableBookingRequestRecord) {
  const details = [
    request.arrivalAt ? `- Thời gian đến: ${formatDateTime(request.arrivalAt)}` : "",
    request.guestCount ? `- Số khách: ${request.guestCount}` : "",
    request.tableNumber ? `- Bàn: ${request.tableNumber}` : "",
  ].filter(Boolean)
  const body = [
    `Chào ${request.customerName || "quý khách"},`,
    "",
    "Cây Phượng K18 xác nhận đã nhận yêu cầu đặt bàn của quý khách.",
    ...details,
    "",
    "Nếu cần thay đổi, quý khách vui lòng trả lời email này.",
    "Hẹn gặp quý khách tại Cây Phượng K18.",
  ].join("\n")
  return `mailto:${request.customerEmail}?subject=${encodeURIComponent("Xác nhận đặt bàn - Cây Phượng K18")}&body=${encodeURIComponent(body)}`
}

function statusLabel(value: TableBookingStatus) {
  const status = value.trim().toUpperCase()
  if (status === "PENDING") return "Chờ tiếp nhận"
  if (status === "CONFIRMED") return "Đã xác nhận"
  if (status === "SERVING") return "Đang phục vụ"
  if (status === "COMPLETED") return "Hoàn tất"
  if (status === "CANCELLED") return "Đã hủy"
  return "—"
}

function availableStatusOptions(status: TableBookingStatus): TableBookingStatus[] {
  const next: Partial<Record<TableBookingStatus, TableBookingStatus[]>> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["SERVING", "CANCELLED"],
    SERVING: ["COMPLETED", "CANCELLED"],
  }

  return [status, ...(next[status] ?? [])]
}

// shortcut: danh sách bàn cố định B01–B20; khi backend có bảng quản lý bàn thì lấy từ API.
const TABLE_NUMBERS = Array.from({ length: 20 }, (_, index) => `B${String(index + 1).padStart(2, "0")}`)

function isToday(value: string | null) {
  if (!value) return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toDateString() === new Date().toDateString()
}

function customerTypeLabel(request: TableBookingRequestRecord) {
  return request.customerType === "WALK_IN" ? "Vãng lai" : "Đặt trước"
}

function formatRequestCode(id: string) {
  return `DB-${id.padStart(6, "0")}`
}

function describeStatusUpdateError(error: unknown) {
  const message = error instanceof Error
    ? error.message
    : "Không thể cập nhật trạng thái yêu cầu đặt bàn."

  if (/Cannot PATCH .*\/api\/v1\/table-booking-requests\//i.test(message)) {
    return "Hiện chưa cập nhật được trạng thái yêu cầu đặt bàn. Vui lòng thử lại sau."
  }

  return message
}

export default function AdminTableBookingRequestsPage() {
  const [requests, setRequests] = useState<TableBookingRequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [keyword, setKeyword] = useState("")
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [statusError, setStatusError] = useState("")
  const [selectedRequest, setSelectedRequest] =
    useState<TableBookingRequestRecord | null>(null)
  const [assigning, setAssigning] = useState<TableBookingRequestRecord | null>(null)
  const [assignTable, setAssignTable] = useState("")
  const [walkInOpen, setWalkInOpen] = useState(false)
  const [walkInTable, setWalkInTable] = useState("")
  const [formSaving, setFormSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const loadRequests = async () => {
    setLoading(true)
    setError("")

    try {
      setRequests(await getTableBookingRequests())
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Không thể tải danh sách yêu cầu đặt bàn.",
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRequests()
  }, [])

  const filteredRequests = useMemo(() => {
    const query = keyword.trim().toLocaleLowerCase("vi")
    if (!query) return requests

    return requests.filter((request) =>
      [
        request.id,
        request.customerName,
        request.customerPhone,
        request.customerEmail ?? "",
        request.note ?? "",
        request.status,
      ].some((value) => String(value).toLocaleLowerCase("vi").includes(query)),
    )
  }, [keyword, requests])
  const pager = usePagination(filteredRequests)

  const pendingCount = requests.filter(
    (request) => request.status === "PENDING",
  ).length

  // Thống kê trong ngày: bỏ yêu cầu đã hủy.
  const todayRequests = requests.filter((request) =>
    request.status !== "CANCELLED" && isToday(visitDate(request)),
  )
  const todayGuests = todayRequests.reduce((sum, request) => sum + (request.guestCount ?? 0), 0)
  const todayWalkIns = todayRequests.filter((request) => request.customerType === "WALK_IN").length
  const busyTables = busyTablesOn(requests, vietnamDate())
  // Xếp bàn cho đơn đặt trước thì xét bàn trống của đúng ngày khách đến.
  const assignBusyTables = assigning ? busyTablesOn(requests, vietnamDate(visitDate(assigning))) : busyTables

  const openAssign = (request: TableBookingRequestRecord) => {
    setFormError("")
    const busy = busyTablesOn(requests, vietnamDate(visitDate(request)))
    setAssignTable(request.tableNumber ?? TABLE_NUMBERS.find((table) => !busy.has(table)) ?? "")
    setAssigning(request)
  }

  // Backend chưa trả lại số bàn, nên giữ số bàn vừa chọn trên màn hình.
  const keepTable = (updated: TableBookingRequestRecord, tableNumber: string | null) => ({
    ...updated,
    tableNumber: updated.tableNumber ?? tableNumber,
  })

  const confirmWithTable = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!assigning || !assignTable) return
    setFormSaving(true)
    setFormError("")
    try {
      const updated = keepTable(await updateTableBookingRequestStatus(assigning.id, "CONFIRMED", assignTable), assignTable)
      setRequests((current) => current.map((item) => item.id === updated.id ? { ...item, ...updated } : item))
      setSelectedRequest((current) => current?.id === updated.id ? { ...current, ...updated } : current)
      setAssigning(null)
    } catch (err) {
      setFormError(describeStatusUpdateError(err))
    } finally {
      setFormSaving(false)
    }
  }

  const addWalkIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (!walkInTable) {
      setFormError("Vui lòng chọn bàn cho khách.")
      return
    }
    setFormSaving(true)
    setFormError("")
    try {
      const created = await createTableBookingRequest({
        customerName: String(form.get("customerName") ?? "").trim(),
        customerPhone: String(form.get("customerPhone") ?? "").trim(),
        note: String(form.get("note") ?? "").trim(),
        arrivalAt: new Date().toISOString(),
        guestCount: Number(form.get("guestCount") ?? 1),
        customerType: "WALK_IN",
        tableNumber: walkInTable,
      })
      // Khách vãng lai ngồi bàn ngay: chuyển thẳng sang Đang phục vụ.
      if (created.id) await updateTableBookingRequestStatus(String(created.id), "SERVING", walkInTable)
      setWalkInOpen(false)
      await loadRequests()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Không thể thêm khách vãng lai.")
    } finally {
      setFormSaving(false)
    }
  }

  const handleStatusChange = async (
    request: TableBookingRequestRecord,
    status: TableBookingStatus,
  ) => {
    if (status === request.status) return
    if (status === "CONFIRMED") {
      openAssign(request)
      return
    }

    const previousStatus = request.status
    setUpdatingId(request.id)
    setStatusError("")
    setRequests((current) => current.map((item) =>
      item.id === request.id ? { ...item, status } : item,
    ))
    setSelectedRequest((current) => current?.id === request.id
      ? { ...current, status }
      : current,
    )

    try {
      const updated = await updateTableBookingRequestStatus(request.id, status)
      setRequests((current) => current.map((item) =>
        item.id === updated.id ? keepTable(updated, item.tableNumber) : item,
      ))
      setSelectedRequest((current) => current?.id === updated.id ? keepTable(updated, current.tableNumber) : current)
    } catch (updateError) {
      setRequests((current) => current.map((item) =>
        item.id === request.id ? { ...item, status: previousStatus } : item,
      ))
      setSelectedRequest((current) => current?.id === request.id
        ? { ...current, status: previousStatus }
        : current,
      )
      setStatusError(describeStatusUpdateError(updateError))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <AdminRoomLayout
      eyebrow="TIẾP NHẬN · ĐẶT BÀN"
      title="Tiếp nhận đặt bàn"
      subtitle="Khách đặt bàn trên website và khách vãng lai đến quán. Xếp bàn khi xác nhận để theo dõi số khách và số bàn trong ngày."
      primaryAction={
        <div className="admin-table-booking-actions">
          <button
            className="admin-secondary-button"
            type="button"
            onClick={() => void loadRequests()}
            disabled={loading}
          >
            {loading ? "Đang tải..." : "↻ Làm mới"}
          </button>
          <button
            className="admin-primary-button"
            type="button"
            onClick={() => {
              setFormError("")
              setWalkInTable(TABLE_NUMBERS.find((table) => !busyTables.has(table)) ?? "")
              setWalkInOpen(true)
            }}
          >
            + Thêm khách vãng lai
          </button>
        </div>
      }
    >
      <section className="admin-s2-stats admin-table-booking-stats">
        <article>
          <span>KHÁCH HÔM NAY</span>
          <strong>{todayGuests}</strong>
          <small>{todayRequests.length - todayWalkIns} lượt đặt trước · {todayWalkIns} lượt vãng lai</small>
        </article>
        <article>
          <span>BÀN ĐANG DÙNG</span>
          <strong>{busyTables.size}/{TABLE_NUMBERS.length}</strong>
          <small>Đã xếp bàn, chưa hoàn tất</small>
        </article>
        <article>
          <span>CHỜ TIẾP NHẬN</span>
          <strong>{pendingCount}</strong>
          <small>Đang chờ xác nhận</small>
        </article>
      </section>

      <section className="admin-s2-table-card admin-table-booking-card">
        <div className="admin-s2-section-heading admin-table-booking-heading">
          <div>
            <span>FORM KHÁCH HÀNG · ĐẶT BÀN</span>
            <h2>Danh sách khách đặt bàn và vãng lai</h2>
          </div>
          <label className="admin-table-booking-search">
            <span>Tìm theo tên, số điện thoại, email hoặc nội dung</span>
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Nhập từ khóa tìm kiếm..."
            />
          </label>
        </div>

        {error && (
          <div className="admin-table-booking-message is-error" role="alert">
            <strong>Không thể tải yêu cầu đặt bàn.</strong>
            <span>{adminMessage(error)}</span>
          </div>
        )}
        {statusError && (
          <div className="admin-table-booking-message is-error" role="alert">
            <strong>Không thể cập nhật trạng thái.</strong>
            <span>{adminMessage(statusError)}</span>
          </div>
        )}

        {loading ? (
          <div className="admin-table-booking-message">
            <strong>Đang tải yêu cầu đặt bàn...</strong>
          </div>
        ) : !error && filteredRequests.length === 0 ? (
          <div className="admin-table-booking-message">
            <strong>{requests.length ? "Không tìm thấy yêu cầu phù hợp" : "Chưa có yêu cầu đặt bàn"}</strong>
            <span>{requests.length ? "Thử thay đổi từ khóa tìm kiếm." : "Khi khách gửi form Đặt bàn trên website, yêu cầu sẽ xuất hiện tại đây."}</span>
          </div>
        ) : !error ? (
          <>
          <div className="admin-s2-table-wrap">
            <table className="admin-s2-table admin-table-booking-table">
              <thead>
                <tr>
                  <th>Mã yêu cầu</th>
                  <th>Khách hàng</th>
                  <th>Liên hệ</th>
                  <th>Thời gian đến</th>
                  <th>Số khách</th>
                  <th>Bàn</th>
                  <th>Ghi chú</th>
                  <th>Trạng thái</th>
                  <th>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {pager.pageRows.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong>{formatRequestCode(request.id)}</strong>
                      <small>Gửi {formatDateTime(request.createdAt)}</small>
                    </td>
                    <td>
                      <strong>{request.customerName || "—"}</strong>
                      <span className={`admin-table-booking-type type-${request.customerType === "WALK_IN" ? "walk-in" : "booked"}`}>
                        {customerTypeLabel(request)}
                      </span>
                    </td>
                    <td>
                      <strong>{request.customerPhone || "—"}</strong>
                      {request.customerPhone && (
                        <CallCustomerLink className="admin-table-booking-call" phone={request.customerPhone}>
                          Gọi khách
                        </CallCustomerLink>
                      )}
                      <small>{request.customerEmail || "Không có email"}</small>
                    </td>
                    <td>{request.arrivalAt ? formatDateTime(request.arrivalAt) : "—"}</td>
                    <td>{request.guestCount ?? "—"}</td>
                    <td><strong>{request.tableNumber ?? "—"}</strong></td>
                    <td className="admin-table-booking-note">
                      {request.note?.trim() || "—"}
                    </td>
                    <td>
                      <div className="admin-table-booking-status-control">
                        {request.status === "COMPLETED" || request.status === "CANCELLED" ? (
                          <span className={`admin-table-booking-status status-${request.status.toLowerCase()}`}>
                            {statusLabel(request.status)}
                          </span>
                        ) : (
                          <select
                            value={request.status}
                            disabled={updatingId === request.id}
                            aria-label={`Trạng thái yêu cầu ${formatRequestCode(request.id)}`}
                            onChange={(event) => void handleStatusChange(
                              request,
                              event.target.value as TableBookingStatus,
                            )}
                          >
                            {availableStatusOptions(request.status).map((status) => (
                              <option key={status} value={status}>{statusLabel(status)}</option>
                            ))}
                          </select>
                        )}
                        {updatingId === request.id && <small>Đang lưu...</small>}
                      </div>
                    </td>
                    <td>
                      <button
                        className="admin-table-booking-detail"
                        type="button"
                        onClick={() => setSelectedRequest(request)}
                      >
                        Xem chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            <AdminPagination {...pager} />
          </>
        ) : null}
      </section>

      <p className="admin-table-booking-footnote">
        Cập nhật theo quy trình: chờ tiếp nhận → đã xác nhận → đang phục vụ → hoàn tất. Có thể hủy yêu cầu trước khi hoàn tất.
      </p>

      <AdminFormModal
        open={Boolean(selectedRequest)}
        eyebrow="CHI TIẾT YÊU CẦU ĐẶT BÀN"
        title={selectedRequest ? formatRequestCode(selectedRequest.id) : "Chi tiết yêu cầu"}
        onClose={() => setSelectedRequest(null)}
        size="wide"
      >
        {selectedRequest && (
          <div className="admin-table-booking-detail-panel">
            <div className="admin-table-booking-detail-grid">
              <div><span>Họ và tên</span><strong>{selectedRequest.customerName || "—"}</strong></div>
              <div><span>Loại khách</span><strong>{customerTypeLabel(selectedRequest)}</strong></div>
              <div><span>Thời gian đến</span><strong>{selectedRequest.arrivalAt ? formatDateTime(selectedRequest.arrivalAt) : "—"}</strong></div>
              <div><span>Số khách</span><strong>{selectedRequest.guestCount ?? "—"}</strong></div>
              <div><span>Bàn</span><strong>{selectedRequest.tableNumber ?? "Chưa xếp bàn"}</strong></div>
              <div><span>Số điện thoại</span><strong>{selectedRequest.customerPhone || "—"}</strong></div>
              <div><span>Email</span><strong>{selectedRequest.customerEmail || "—"}</strong></div>
              <div><span>Thời gian gửi</span><strong>{formatDateTime(selectedRequest.createdAt)}</strong></div>
              <div><span>Trạng thái</span><strong>{statusLabel(selectedRequest.status)}</strong></div>
            </div>
            <div className="admin-table-booking-detail-note">
              <span>Ghi chú của khách</span>
              <p>{selectedRequest.note?.trim() || "Khách không để lại ghi chú."}</p>
            </div>
            {selectedRequest.customerEmail ? (
              <a className="admin-primary-button admin-table-booking-call-button" href={confirmationMailto(selectedRequest)}>
                Gửi mail xác nhận
              </a>
            ) : selectedRequest.customerPhone && (
              <CallCustomerLink className="admin-primary-button admin-table-booking-call-button" phone={selectedRequest.customerPhone}>
                Gọi khách hàng
              </CallCustomerLink>
            )}
          </div>
        )}
      </AdminFormModal>

      <AdminFormModal
        open={Boolean(assigning)}
        eyebrow="XÁC NHẬN ĐẶT BÀN"
        title={assigning ? `Xếp bàn cho ${assigning.customerName || formatRequestCode(assigning.id)}` : "Xếp bàn"}
        onClose={() => !formSaving && setAssigning(null)}
      >
        {assigning && (
          <form className="admin-s2-form admin-s2-form--modal" onSubmit={confirmWithTable}>
            <p className="admin-s2-full">
              {assigning.arrivalAt ? `Khách đến lúc ${formatDateTime(assigning.arrivalAt)}` : "Khách chưa chọn thời gian đến"}
              {assigning.guestCount ? ` · ${assigning.guestCount} khách` : ""}. Chọn bàn trước khi xác nhận.
            </p>
            <label className="admin-s2-full">
              <span>Bàn *</span>
              <select required value={assignTable} onChange={(event) => setAssignTable(event.target.value)}>
                <option value="" disabled>Chọn bàn</option>
                {TABLE_NUMBERS.map((table) => (
                  <option key={table} value={table} disabled={assignBusyTables.has(table) && table !== assigning.tableNumber}>
                    {table}{assignBusyTables.has(table) && table !== assigning.tableNumber ? " · đã có khách" : ""}
                  </option>
                ))}
              </select>
            </label>
            {formError && <div className="admin-room-form-notice error admin-s2-full">⚠ {adminMessage(formError)}</div>}
            <div className="admin-s2-form-actions admin-s2-full">
              <button className="admin-secondary-button" type="button" onClick={() => setAssigning(null)} disabled={formSaving}>Hủy</button>
              <button className="admin-primary-button" type="submit" disabled={formSaving || !assignTable}>
                {formSaving ? "Đang lưu..." : "Xác nhận và xếp bàn"}
              </button>
            </div>
          </form>
        )}
      </AdminFormModal>

      <AdminFormModal
        open={walkInOpen}
        eyebrow="KHÁCH VÃNG LAI · NHÀ HÀNG"
        title="Thêm khách vãng lai"
        onClose={() => !formSaving && setWalkInOpen(false)}
      >
        <form className="admin-s2-form admin-s2-form--modal" onSubmit={addWalkIn}>
          <label>
            <span>Tên khách *</span>
            <input required name="customerName" placeholder="Nhập tên khách" />
          </label>
          <label>
            <span>Số điện thoại *</span>
            <input required name="customerPhone" type="tel" maxLength={15} pattern="[0-9 +\(\)\-.]{9,15}" placeholder="09xx xxx xxx" />
          </label>
          <label>
            <span>Số khách *</span>
            <input required name="guestCount" type="number" min="1" max="50" defaultValue="2" />
          </label>
          <label>
            <span>Bàn *</span>
            <select required value={walkInTable} onChange={(event) => setWalkInTable(event.target.value)}>
              <option value="" disabled>Chọn bàn</option>
              {TABLE_NUMBERS.map((table) => (
                  <option key={table} value={table} disabled={busyTables.has(table) && table !== ""}>
                    {table}{busyTables.has(table) && table !== "" ? " · đang có khách" : ""}
                  </option>
                ))}
            </select>
          </label>
          <label className="admin-s2-full">
            <span>Ghi chú</span>
            <textarea name="note" rows={3} placeholder="Yêu cầu của khách..." />
          </label>
          {formError && <div className="admin-room-form-notice error admin-s2-full">⚠ {adminMessage(formError)}</div>}
          <div className="admin-s2-form-actions admin-s2-full">
            <button className="admin-secondary-button" type="button" onClick={() => setWalkInOpen(false)} disabled={formSaving}>Hủy</button>
            <button className="admin-primary-button" type="submit" disabled={formSaving}>
              {formSaving ? "Đang lưu..." : "Nhận khách vào bàn"}
            </button>
          </div>
        </form>
      </AdminFormModal>
    </AdminRoomLayout>
  )
}

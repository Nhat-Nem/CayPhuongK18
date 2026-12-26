import { adminMessage } from "@/app/components/admin/adminMessage"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import AdminFormModal from "@/app/components/admin/AdminFormModal"
import AdminPagination, { usePagination } from "@/app/components/admin/AdminPagination"
import AdminRoomLayout from "@/app/components/admin/AdminRoomLayout"
import RoomPromotionField from "@/app/components/admin/RoomPromotionField"
import { vatOf } from "@/app/utils/vat"
import DateField from "@/app/components/common/DateField"
import type { RoomPrototype } from "@/app/data/roomPrototype"
import { promotionDiscount, type PromotionRecord } from "@/app/services/promotionStore"
import { getRooms } from "@/app/services/roomApi"
import {
  checkInRoomStay,
  checkOutRoomStay,
  getRoomStays,
  type RoomStayPaymentMethod,
  type RoomStayRecord,
} from "@/app/services/roomStayApi"
import {
  createWalkIn,
  deleteWalkIn,
  getWalkIns,
  type ServiceType,
  type WalkInRecord,
} from "@/app/services/walkInApi"


function compareWalkInsNewestFirst(a: WalkInRecord, b: WalkInRecord) {
  const aTime = Date.parse(a.createdAt)
  const bTime = Date.parse(b.createdAt)

  if (Number.isFinite(aTime) && Number.isFinite(bTime) && aTime !== bTime) {
    return bTime - aTime
  }

  return b.id - a.id
}

function formatMoney(value: number) {
  return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(value)} VNĐ`
}

type WalkInRoomAction =
  | { kind: "check-in"; record: WalkInRecord }
  | { kind: "check-out"; record: WalkInRecord; stay: RoomStayRecord }

// Giống backend khi trả phòng: đếm theo ngày lịch, tối thiểu 1 đêm.
function nightsSince(checkInAt: string) {
  const day = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  return Math.max(1, Math.round((day(new Date()) - day(new Date(checkInAt))) / 86400000))
}

type AdminWalkInPageProps = {
  /** Hiển thị bên trong trang Tiếp nhận đặt phòng (không tự bọc layout). */
  embedded?: boolean
  /** Mỗi lần tăng thì mở form tiếp nhận (nút ở trang cha). */
  createSignal?: number
}

/** Khách vãng lai chỉ dành cho phòng nghỉ; khách nhà hàng ghi ở Tiếp nhận đặt bàn. */
export default function AdminWalkInPage({ embedded = false, createSignal = 0 }: AdminWalkInPageProps) {
  const [rooms, setRooms] = useState<RoomPrototype[]>([])
  const [roomStays, setRoomStays] = useState<RoomStayRecord[]>([])
  const [rows, setRows] = useState<WalkInRecord[]>([])
  const [showForm, setShowForm] = useState(false)
  const service: ServiceType = "Phòng nghỉ"
  const [query, setQuery] = useState("")
  const [error, setError] = useState("")
  const [roomDataError, setRoomDataError] = useState("")
  const [saving, setSaving] = useState(false)
  const [activeRoomAction, setActiveRoomAction] = useState<WalkInRoomAction | null>(null)
  const [selectedRoomId, setSelectedRoomId] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<RoomStayPaymentMethod>("CASH")
  const [promotion, setPromotion] = useState<PromotionRecord | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState("")

  const loadData = async () => {
    setError("")
    const [roomResult, walkInResult, stayResult] = await Promise.allSettled([
      getRooms(),
      getWalkIns(),
      getRoomStays(),
    ])

    if (walkInResult.status === "fulfilled") {
      setRows(walkInResult.value.filter((item) => item.service === "Phòng nghỉ").sort(compareWalkInsNewestFirst))
    } else {
      setError(walkInResult.reason instanceof Error
        ? walkInResult.reason.message
        : "Không thể tải danh sách khách vãng lai.",
      )
    }

    setRooms(roomResult.status === "fulfilled" ? roomResult.value : [])
    setRoomStays(stayResult.status === "fulfilled" ? stayResult.value : [])
    const roomIssue = roomResult.status === "rejected" ? roomResult.reason
      : stayResult.status === "rejected" ? stayResult.reason
        : null
    setRoomDataError(roomIssue instanceof Error
      ? roomIssue.message
      : roomIssue
        ? "Không thể tải dữ liệu phòng và lưu trú."
        : "",
    )
  }

  useEffect(() => {
    void loadData()
  }, [])

  useEffect(() => {
    if (createSignal === 0) return
    setError("")
    setShowForm(true)
  }, [createSignal])

  const filteredRows = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase("vi")

    return rows.filter(
      (item) =>
        !keyword ||
        [item.code, item.fullName, item.phone, item.note ?? ""]
          .join(" ")
          .toLocaleLowerCase("vi")
          .includes(keyword),
    )
  }, [query, rows])
  const pager = usePagination(filteredRows)

  const stats = useMemo(
    () => ({
      total: rows.length,
      waiting: rows.filter((item) => item.status === "Chờ tiếp nhận").length,
      serving: rows.filter((item) => item.status === "Đang phục vụ").length,
    }),
    [rows],
  )

  const occupiedRoomIds = useMemo(() => new Set(
    roomStays
      .filter((stay) => stay.status === "CHECKED_IN")
      .map((stay) => String(stay.roomId)),
  ), [roomStays])

  const availableRooms = useMemo(
    () => roomDataError
      ? []
      : rooms.filter((room) => room.status === "AVAILABLE" && !occupiedRoomIds.has(String(room.id))),
    [occupiedRoomIds, roomDataError, rooms],
  )

  const getActiveStay = (record: WalkInRecord) =>
    roomStays.find((stay) =>
      String(stay.walkInVisitId) === String(record.id) && stay.status === "CHECKED_IN",
    )

  const closeForm = () => {
    setShowForm(false)
    setError("")
  }

  const roomName = (roomId: number | null) => {
    const room = rooms.find((item) => item.id === roomId)
    return room ? `${room.name} · ${room.code}` : "—"
  }

  const addGuest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const form = new FormData(event.currentTarget)
    const roomIdValue = String(form.get("roomId") ?? "").trim()

    if (service === "Phòng nghỉ" && !roomIdValue) {
      setError("Vui lòng chọn phòng cho khách lưu trú.")
      return
    }

    setSaving(true)
    setError("")

    try {
      await createWalkIn({
        fullName: String(form.get("fullName") ?? "").trim(),
        phone: String(form.get("phone") ?? "").trim(),
        service,
        guests: Number(form.get("guests") ?? 1),
        roomId:
          service === "Phòng nghỉ" && roomIdValue
            ? Number(roomIdValue)
            : null,
        note: String(form.get("note") ?? "").trim(),
      })

      setShowForm(false)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tiếp nhận khách")
    } finally {
      setSaving(false)
    }
  }

  const openRoomCheckIn = (record: WalkInRecord) => {
    const assignedRoom = availableRooms.find((room) => room.id === record.roomId)
    setSelectedRoomId(String(assignedRoom?.id ?? availableRooms[0]?.id ?? ""))
    setActionError("")
    setActiveRoomAction({ kind: "check-in", record })
  }

  const openRoomCheckOut = (record: WalkInRecord) => {
    const stay = getActiveStay(record)
    if (!stay) {
      setRoomDataError("Không tìm thấy lượt lưu trú đang mở cho khách này. Hãy làm mới dữ liệu hoặc kiểm tra lượt nhận phòng.")
      return
    }

    setPaymentMethod("CASH")
    setPromotion(null)
    setActionError("")
    setActiveRoomAction({ kind: "check-out", record, stay })
  }

  const submitRoomAction = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!activeRoomAction) return

    setActionLoading(true)
    setActionError("")

    try {
      if (activeRoomAction.kind === "check-in") {
        if (!selectedRoomId) {
          setActionError("Chọn phòng còn trống để nhận khách.")
          return
        }
        const formData = new FormData(event.currentTarget)
        const identity = {
          identityNumber: String(formData.get("identityNumber") ?? "").trim(),
          dateOfBirth: String(formData.get("dateOfBirth") ?? ""),
        }
        await checkInRoomStay({
          ...identity,
          roomId: selectedRoomId,
          walkInVisitId: String(activeRoomAction.record.id),
        })
      } else {
        await checkOutRoomStay(activeRoomAction.stay.id, paymentMethod, promotion?.id)
      }

      setActiveRoomAction(null)
      await loadData()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Không thể cập nhật lượt lưu trú.")
    } finally {
      setActionLoading(false)
    }
  }

  const removeRow = async (id: number) => {
    if (!window.confirm("Xóa lượt khách vãng lai này?")) return

    try {
      await deleteWalkIn(id)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa lượt khách")
    }
  }

  const checkoutAmount = activeRoomAction?.kind === "check-out"
    ? nightsSince(activeRoomAction.stay.checkInAt) * Number(activeRoomAction.stay.roomPrice)
    : 0
  const checkoutDiscount = promotionDiscount(promotion, checkoutAmount)
  const checkoutNet = checkoutAmount - checkoutDiscount
  const checkoutVat = vatOf(checkoutNet)
  // Backend chưa có discountAmount sẽ bỏ qua ưu đãi và ghi doanh thu nguyên giá, nên chặn xác nhận.
  const promotionSupported = activeRoomAction?.kind === "check-out" && activeRoomAction.stay.discountAmount !== undefined

  const content = (
    <>
      <section className="admin-s2-stats">
        <article>
          <span>Tổng lượt ghi nhận</span>
          <strong>{stats.total}</strong>
          <small>Tổng số lượt khách</small>
        </article>
        <article>
          <span>Chờ tiếp nhận</span>
          <strong>{stats.waiting}</strong>
          <small>Cần xử lý</small>
        </article>
        <article>
          <span>Đang phục vụ</span>
          <strong>{stats.serving}</strong>
          <small>Đang hoạt động</small>
        </article>
      </section>

      {!showForm && error && <p className="booking-form-error">{adminMessage(error)}</p>}

      {roomDataError && (
        <div className="admin-room-booking-message error" role="alert">
          <strong>Chưa tải được dữ liệu phòng hoặc lưu trú</strong>
          <p>{adminMessage(roomDataError)}</p>
        </div>
      )}

      <section className="admin-s2-table-card">
        <div className="admin-s2-section-heading">
          <div>
            <span>DANH SÁCH TRONG NGÀY</span>
            <h2>Khách vãng lai đã ghi nhận</h2>
          </div>
          <label className="admin-room-search">
            <span>⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm tên, SĐT, mã..."
            />
          </label>
        </div>

        <div className="admin-s2-table-wrap">
          <table className="admin-s2-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Khách hàng</th>
                <th>Phòng</th>
                <th>Số khách</th>
                <th>Ghi chú</th>
                <th>Trạng thái</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {pager.pageRows.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.code}</strong>
                  </td>
                  <td>
                    <strong>{item.fullName}</strong>
                    <small>{item.phone}</small>
                  </td>
                  <td>{roomName(item.roomId)}</td>
                  <td>{item.guests}</td>
                  <td>{item.note || "—"}</td>
                  <td>
                    <span className={`admin-room-booking-status status-${item.status === "Đang phục vụ" ? "serving" : item.status === "Hoàn tất" ? "completed" : "pending"}`}>
                      {item.status === "Đang phục vụ" ? "Đang lưu trú" : item.status}
                    </span>
                  </td>
                  <td>
                    <div className="admin-room-booking-row-actions">
                      {item.service === "Phòng nghỉ" && item.status === "Chờ tiếp nhận" && (
                        <button
                          className="admin-primary-button admin-room-booking-action-button"
                          type="button"
                          disabled={availableRooms.length === 0 || Boolean(roomDataError)}
                          onClick={() => openRoomCheckIn(item)}
                        >
                          Nhận phòng
                        </button>
                      )}
                      {item.service === "Phòng nghỉ" && item.status === "Đang phục vụ" && (
                        <button
                          className="admin-primary-button admin-room-booking-action-button"
                          type="button"
                          disabled={!getActiveStay(item) || Boolean(roomDataError)}
                          onClick={() => openRoomCheckOut(item)}
                        >
                          {getActiveStay(item) ? "Trả phòng & thanh toán" : "Thiếu lượt lưu trú"}
                        </button>
                      )}
                      {/* Xóa khách đang ở thì phòng bị giữ mãi vì không còn chỗ bấm trả phòng. */}
                      {!(item.status === "Đang phục vụ" && (roomDataError || getActiveStay(item))) && (
                        <button
                          className="admin-icon-button danger"
                          type="button"
                          onClick={() => void removeRow(item.id)}
                          title="Xóa"
                        >
                          ⌫
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <AdminPagination {...pager} />

        {filteredRows.length === 0 && (
          <div className="admin-room-empty">
            <strong>Không có kết quả phù hợp</strong>
            <span>Hãy thử một từ khóa khác.</span>
          </div>
        )}
      </section>

      <AdminFormModal
        open={showForm}
        eyebrow="BIỂU MẪU TIẾP NHẬN"
        title="Tiếp nhận khách vãng lai (phòng nghỉ)"
        size="wide"
        onClose={closeForm}
      >
        <form className="admin-s2-form admin-s2-form--modal" onSubmit={addGuest}>
          <label>
            <span>Họ và tên *</span>
            <input required name="fullName" placeholder="Nhập tên khách" />
          </label>

          <label>
            <span>Số điện thoại *</span>
            <input
              required
              name="phone"
              type="tel"
              maxLength={15}
              pattern="[0-9 +\(\)\-.]{9,15}"
              placeholder="09xx xxx xxx"
            />
          </label>

          <label>
            <span>Số khách *</span>
            <input required name="guests" type="number" min="1" defaultValue="1" />
          </label>

          {service === "Phòng nghỉ" && (
            <label className="admin-s2-full">
              <span>Phòng *</span>
              <select name="roomId" required defaultValue="">
                <option value="" disabled>
                  Chọn phòng đang hoạt động
                </option>
                {availableRooms.map((room) => (
                  <option value={room.id} key={room.id}>
                    {room.name} · {room.code}
                  </option>
                ))}
              </select>
              {availableRooms.length === 0 && (
                <small>Hiện không còn phòng trống để tiếp nhận.</small>
              )}
            </label>
          )}

          <label className="admin-s2-full">
            <span>Ghi chú</span>
            <textarea
              name="note"
              rows={4}
              placeholder="Nhu cầu hoặc ghi chú của khách..."
            />
          </label>

          {error && (
            <div className="admin-room-form-notice error admin-s2-full">
              ⚠ {adminMessage(error)}
            </div>
          )}

          <div className="admin-s2-form-actions admin-s2-full">
            <button
              className="admin-secondary-button"
              type="button"
              onClick={closeForm}
            >
              Hủy
            </button>
            <button
              className="admin-primary-button"
              disabled={saving || (service === "Phòng nghỉ" && availableRooms.length === 0)}
              type="submit"
            >
              {saving ? "Đang lưu..." : "Lưu thông tin khách"}
            </button>
          </div>
        </form>
      </AdminFormModal>
      <AdminFormModal
        open={Boolean(activeRoomAction)}
        eyebrow="QUẢN LÝ LƯU TRÚ"
        title={activeRoomAction?.kind === "check-out" ? "Trả phòng và thanh toán" : "Nhận phòng khách vãng lai"}
        onClose={() => !actionLoading && setActiveRoomAction(null)}
      >
        {activeRoomAction?.kind === "check-in" ? (
          <form className="admin-s2-form admin-s2-form--modal admin-room-booking-action-form" onSubmit={submitRoomAction}>
            <p className="admin-room-booking-modal-note admin-s2-full">
              Chọn phòng còn trống cho <strong>{activeRoomAction.record.fullName}</strong>. Giá theo đêm sẽ lấy từ thông tin phòng.
            </p>
            <label className="admin-s2-full">
              <span>Phòng còn trống</span>
              <select value={selectedRoomId} onChange={(event) => setSelectedRoomId(event.target.value)} required>
                {availableRooms.length === 0 ? (
                  <option value="">Không có phòng còn trống</option>
                ) : availableRooms.map((room) => (
                  <option key={room.id} value={room.id}>{room.name} · {room.code} · {formatMoney(room.price)}/đêm</option>
                ))}
              </select>
            </label>
            {/* Backend hiện chưa lưu hai trường này (bị bỏ qua khi gửi); khi backend thêm cột thì tự nhận đúng tên identityNumber, dateOfBirth. */}
            <label className="admin-s2-full">
              <span>Số CCCD/căn cước *</span>
              <input
                name="identityNumber"
                required
                inputMode="numeric"
                autoComplete="off"
                pattern="[0-9]{12}|[0-9]{9}"
                title="CCCD gồm 12 chữ số (CMND cũ 9 chữ số)."
                placeholder="Nhập 12 số trên CCCD của khách"
              />
            </label>
            <label className="admin-s2-full">
              <span>Ngày sinh *</span>
              <DateField name="dateOfBirth" required max={new Date().toISOString().slice(0, 10)} aria-label="Ngày sinh" />
              <small>Đối chiếu với giấy tờ và đúng họ tên khách trước khi nhận phòng.</small>
            </label>
            {actionError && <div className="admin-room-booking-modal-error admin-s2-full" role="alert">{adminMessage(actionError)}</div>}
            <div className="admin-s2-form-actions admin-s2-full">
              <button className="admin-secondary-button" type="button" onClick={() => setActiveRoomAction(null)} disabled={actionLoading}>Hủy</button>
              <button className="admin-primary-button" type="submit" disabled={actionLoading || availableRooms.length === 0}>
                {actionLoading ? "Đang nhận phòng..." : "Xác nhận nhận phòng"}
              </button>
            </div>
          </form>
        ) : activeRoomAction?.kind === "check-out" ? (
          <form className="admin-s2-form admin-s2-form--modal admin-room-booking-action-form" onSubmit={submitRoomAction}>
            <p className="admin-room-booking-modal-note admin-s2-full">
              {activeRoomAction.stay.room?.name || `Phòng #${activeRoomAction.stay.roomId}`} · {formatMoney(Number(activeRoomAction.stay.roomPrice))}/đêm. Hệ thống tính tiền theo số đêm lưu trú và ghi doanh thu sau khi xác nhận thanh toán.
            </p>
            <RoomPromotionField
              promotion={promotion}
              onChange={setPromotion}
              supported={promotionSupported}
              disabled={actionLoading}
            />
            <div className="admin-order-payment-summary admin-s2-full">
              <p>
                <span>Tiền phòng ({nightsSince(activeRoomAction.stay.checkInAt)} đêm)</span>
                <span>{formatMoney(checkoutAmount)}</span>
              </p>
              {promotion && (
                <p className="admin-order-payment-discount">
                  <span>Ưu đãi {promotion.name}</span>
                  <span>-{formatMoney(checkoutDiscount)}</span>
                </p>
              )}
              <p>
                <span>VAT 8%</span>
                <span>+{formatMoney(checkoutVat)}</span>
              </p>
              <p className="admin-order-payment-total">
                Thành tiền dự kiến: <strong>{formatMoney(checkoutNet + checkoutVat)}</strong>
              </p>
            </div>
            <label className="admin-s2-full">
              <span>Phương thức thanh toán</span>
              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as RoomStayPaymentMethod)}>
                <option value="CASH">Tiền mặt</option>
                <option value="BANK_TRANSFER">Chuyển khoản</option>
                <option value="CARD">Thẻ</option>
              </select>
            </label>
            {actionError && <div className="admin-room-booking-modal-error admin-s2-full" role="alert">{adminMessage(actionError)}</div>}
            <div className="admin-s2-form-actions admin-s2-full">
              <button className="admin-secondary-button" type="button" onClick={() => setActiveRoomAction(null)} disabled={actionLoading}>Hủy</button>
              <button className="admin-primary-button" type="submit" disabled={actionLoading || (promotion !== null && !promotionSupported)}>
                {actionLoading ? "Đang lưu thanh toán..." : "Xác nhận trả phòng"}
              </button>
            </div>
          </form>
        ) : null}
      </AdminFormModal>
    </>
  )

  if (embedded) return content

  return (
    <AdminRoomLayout
      eyebrow="TIẾP NHẬN TRỰC TIẾP"
      title="Tiếp nhận khách vãng lai"
      subtitle="Khách đến thuê phòng trực tiếp, không đặt trước."
      primaryAction={
        <button
          className="admin-primary-button"
          type="button"
          onClick={() => {
            setError("")
            setShowForm(true)
          }}
        >
          + Tiếp nhận khách vãng lai
        </button>
      }
    >
      {content}
    </AdminRoomLayout>
  )
}

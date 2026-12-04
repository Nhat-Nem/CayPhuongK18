import { adminMessage } from "@/app/components/admin/adminMessage"
import { useEffect, useMemo, useState } from "react"
import AdminRoomLayout from "@/app/components/admin/AdminRoomLayout"
import AdminFormModal from "@/app/components/admin/AdminFormModal"
import RoomForm from "@/app/components/admin/RoomForm"
import DeleteRoomDialog from "@/app/components/admin/DeleteRoomDialog"
import { resolveImageSource } from "@/app/config/assets"
import { routes } from "@/app/config/routes"
import {
  formatRoomPrice,
  getRoomStatusLabel,
  type RoomPrototype,
  type RoomStatus,
} from "@/app/data/roomPrototype"
import { deleteRoom, getRooms } from "@/app/services/roomApi"


function compareNewestIdFirst(
  a: { id: string | number },
  b: { id: string | number },
) {
  return String(b.id).localeCompare(String(a.id), undefined, {
    numeric: true,
    sensitivity: "base",
  })
}

function initialNotice() {
  const saved = new URLSearchParams(window.location.search).get("saved")
  if (saved === "created") return "Đã thêm phòng mới."
  if (saved === "updated") return "Đã cập nhật thông tin phòng."
  return ""
}

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState<RoomPrototype[]>([])
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<"ALL" | RoomStatus>("ALL")
  const [roomToDelete, setRoomToDelete] = useState<RoomPrototype | null>(null)
  const [deleteError, setDeleteError] = useState("")
  const [deletingRoomId, setDeletingRoomId] = useState<number | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [notice, setNotice] = useState(initialNotice)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const loadRooms = async () => {
    setLoading(true)
    try {
      const roomRows = await getRooms()
      setRooms([...roomRows].sort(compareNewestIdFirst))
      setError("")
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể tải danh sách phòng",
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRooms()
  }, [])

  const filteredRooms = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase("vi")
    return rooms.filter((room) => {
      const matchesStatus = status === "ALL" || room.status === status
      const matchesKeyword =
        !keyword ||
        [room.code, room.name, room.type]
          .join(" ")
          .toLocaleLowerCase("vi")
          .includes(keyword)
      return matchesStatus && matchesKeyword
    })
  }, [query, rooms, status])

  const confirmDelete = async (room: RoomPrototype) => {
    setDeleteError("")
    setDeletingRoomId(room.id)

    try {
      await deleteRoom(room.id)
      setRoomToDelete(null)
      setNotice(`Đã xóa phòng ${room.code}.`)
      await loadRooms()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể xóa phòng."
      const normalizedMessage = message.toLocaleLowerCase("vi")
      const hasRelatedRecords = [
        "foreign key",
        "constraint fails",
        "cannot delete or update a parent row",
        "er_row_is_referenced",
        "stay history",
      ].some((keyword) => normalizedMessage.includes(keyword))

      setDeleteError(
        hasRelatedRecords
          ? "Không thể xóa phòng này vì phòng đã có dữ liệu lưu trú liên quan. Để giữ lịch sử đặt phòng và lưu trú, hãy đóng hộp thoại rồi chuyển trạng thái phòng sang Tạm ngưng."
          : message,
      )
    } finally {
      setDeletingRoomId(null)
    }
  }

  return (
    <AdminRoomLayout
      title="Danh sách phòng"
      subtitle="Xem danh sách phòng và cập nhật tình trạng hoạt động của từng phòng."
      primaryAction={
        <button
          className="admin-primary-button"
          type="button"
          onClick={() => setShowCreate(true)}
        >
          + Thêm phòng
        </button>
      }
    >
      <section className="admin-room-stats" aria-label="Tổng quan phòng">
        <article>
          <span>Tổng số phòng</span>
          <strong>{rooms.length}</strong>
          <small>Tổng số phòng</small>
        </article>
        <article>
          <span>Đang hoạt động</span>
          <strong>
            {rooms.filter((room) => room.status === "AVAILABLE").length}
          </strong>
          <small>Hiển thị cho khách</small>
        </article>
        <article>
          <span>Tạm ngưng</span>
          <strong>
            {rooms.filter((room) => room.status === "UNAVAILABLE").length}
          </strong>
          <small>Ẩn khỏi trang khách</small>
        </article>
      </section>

      <section className="admin-room-panel">
        <div className="admin-room-toolbar">
          <label className="admin-room-search">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Tìm kiếm phòng"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo mã, tên, loại phòng..."
            />
          </label>

          <select
            aria-label="Lọc trạng thái"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "ALL" | RoomStatus)
            }
          >
            <option value="ALL">Tất cả</option>
            <option value="AVAILABLE">{getRoomStatusLabel("AVAILABLE")}</option>
            <option value="UNAVAILABLE">
              {getRoomStatusLabel("UNAVAILABLE")}
            </option>
          </select>

          <span className="admin-room-result-count">
            {filteredRooms.length} kết quả
          </span>
        </div>

        {notice && (
          <div className="admin-room-inline-notice">
            <span>✓</span>
            {notice}
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Đóng thông báo"
            >
              ×
            </button>
          </div>
        )}

        {error && rooms.length > 0 && <div className="admin-room-form-notice error">⚠ {adminMessage(error)}</div>}

        {loading && (
          <div className="admin-room-empty">
            <strong>Đang tải dữ liệu...</strong>
          </div>
        )}

        {!loading && (
          <div className="admin-room-table-wrap">
            <table className="admin-room-table">
              <thead>
                <tr>
                  <th>Phòng</th>
                  <th>Loại</th>
                  <th>Giá / đêm</th>
                  <th>Sức chứa</th>
                  <th>Trạng thái</th>
                  <th aria-label="Thao tác" />
                </tr>
              </thead>
              <tbody>
                {filteredRooms.map((room) => (
                  <tr key={room.id}>
                    <td>
                      <div className="admin-room-cell">
                        <img
                          src={resolveImageSource(room.images[0])}
                          alt=""
                        />
                        <div>
                          <strong>{room.name}</strong>
                          <span>{room.code}</span>
                        </div>
                      </div>
                    </td>
                    <td>{room.type}</td>
                    <td>
                      <strong>{formatRoomPrice(room.price)}</strong>
                    </td>
                    <td>{room.capacity} khách</td>
                    <td>
                      <span
                        className={`admin-room-status ${
                          room.status === "AVAILABLE" ? "active" : "paused"
                        }`}
                      >
                        {getRoomStatusLabel(room.status)}
                      </span>
                    </td>
                    <td>
                      <div className="admin-room-row-actions">
                        <a
                          className="admin-icon-button"
                          href={`${routes.adminRoomEdit}?id=${room.id}`}
                          aria-label={`Sửa ${room.name}`}
                          title="Sửa phòng"
                        >
                          ✎
                        </a>
                        <button
                          className="admin-icon-button danger"
                          type="button"
                          onClick={() => {
                            setDeleteError("")
                            setRoomToDelete(room)
                          }}
                          aria-label={`Xóa ${room.name}`}
                          title="Xóa phòng"
                        >
                          ⌫
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredRooms.length === 0 && (
          <div className="admin-room-empty">
            <strong>{error ? "Chưa tải được danh sách phòng" : rooms.length === 0 ? "Chưa có phòng nào" : "Không tìm thấy phòng phù hợp"}</strong>
            <span>{error ? "Không thể kết nối để tải phòng. Vui lòng thử lại." : rooms.length === 0 ? "Bấm “Thêm phòng” để tạo phòng đầu tiên." : "Hãy đổi từ khóa hoặc bộ lọc trạng thái."}</span>
            {error && <button type="button" className="admin-secondary-button" onClick={() => void loadRooms()}>Tải lại</button>}
          </div>
        )}
      </section>

      <AdminFormModal
        open={showCreate}
        eyebrow="QUẢN LÝ PHÒNG"
        title="Thêm phòng mới"
        size="wide"
        onClose={() => setShowCreate(false)}
      >
        <RoomForm
          mode="create"
          inModal
          onCancel={() => setShowCreate(false)}
          onSaved={async () => {
            setShowCreate(false)
            setNotice("Đã thêm phòng mới.")
            await loadRooms()
          }}
        />
      </AdminFormModal>

      <DeleteRoomDialog
        room={roomToDelete}
        error={deleteError}
        isDeleting={deletingRoomId !== null && deletingRoomId === roomToDelete?.id}
        onCancel={() => {
          if (deletingRoomId !== null) return
          setRoomToDelete(null)
          setDeleteError("")
        }}
        onConfirm={(room) => void confirmDelete(room)}
      />
    </AdminRoomLayout>
  )
}

// @ts-nocheck -- imported legacy code written for looser compiler settings
import { adminMessage } from "@/app/components/admin/adminMessage"
import { useEffect, useMemo, useState } from "react"
import AdminPagination, { usePagination } from "@/app/components/admin/AdminPagination"
import AdminRoomLayout from "@/app/components/admin/AdminRoomLayout"
import DateField from "@/app/components/common/DateField"
import { getAuthenticatedUser } from "@/app/utils/adminAuth"
import { getOrders, type OrderRecord } from "@/app/services/orderApi"
import {
  getFoodRevenueReport,
  getHotelRevenueReport,
  getRoomStayRevenueRecords,
  type FoodRevenueItem,
  type FoodRevenueResponse,
  type HotelRevenueResponse,
  type RoomStayRevenueRecord,
} from "@/app/services/revenueApi"

type RevenueTab = "food" | "hotel" | "restaurant"
type FoodRow = {
  menuItemId: string
  menuItemName: string
  quantitySold: number
  revenue: number
}
type DailyRevenueRow = {
  date: string
  revenue: number
  count: number
}
type TotalDailyRow = DailyRevenueRow & { food: number; hotel: number }

const TAB_LABELS: Record<RevenueTab, string> = {
  food: "Doanh thu món ăn",
  hotel: "Doanh thu khách sạn",
  restaurant: "Tổng doanh thu",
}

function numeric(value: unknown) {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatMoney(value: number) {
  return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(value)} VNĐ`
}

function dateKey(value: string | null | undefined) {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}

function formatDate(value: string | null | undefined) {
  const key = dateKey(value)
  if (!key) return "—"
  const [year, month, day] = key.split("-")
  return `${day}/${month}/${year}`
}

function formatPaymentMethod(value: string | null | undefined) {
  if (value === "CASH") return "Tiền mặt"
  if (value === "BANK_TRANSFER") return "Chuyển khoản"
  if (value === "CARD") return "Thẻ"
  return "—"
}

function isInDateRange(value: string | null | undefined, from: string, to: string) {
  const key = dateKey(value)
  if (!key) return false
  if (from && key < from) return false
  if (to && key > to) return false
  return true
}

function nightsBetween(checkIn: string, checkOut: string | null) {
  if (!checkOut) return 0
  const start = dateKey(checkIn)
  const end = dateKey(checkOut)
  if (!start || !end) return 0
  const [sy, sm, sd] = start.split("-").map(Number)
  const [ey, em, ed] = end.split("-").map(Number)
  const difference = (Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000
  return Math.max(1, Math.round(difference))
}

function groupFoodItems(orders: OrderRecord[]): FoodRow[] {
  const grouped = new Map<string, FoodRow>()

  for (const order of orders) {
    if (order.paymentStatus !== "PAID" || !order.paidAt) continue
    for (const item of order.items ?? []) {
      const id = String(item.menuItemId)
      const current = grouped.get(id) ?? {
        menuItemId: id,
        menuItemName: item.menuItem?.name?.trim() || `Món #${id}`,
        quantitySold: 0,
        revenue: 0,
      }
      const quantity = numeric(item.quantity)
      current.quantitySold += quantity
      current.revenue += quantity * numeric(item.unitPrice)
      grouped.set(id, current)
    }
  }

  return [...grouped.values()].sort((a, b) => b.revenue - a.revenue)
}

function mapFoodRows(items: FoodRevenueItem[] = []): FoodRow[] {
  return items.map((item) => ({
    menuItemId: String(item.menuItemId),
    menuItemName: item.menuItemName,
    quantitySold: numeric(item.quantitySold),
    revenue: numeric(item.revenue),
  }))
}

function buildDailyRows(rows: Array<{ paidAt: string | null; revenue: number }>): DailyRevenueRow[] {
  const grouped = new Map<string, DailyRevenueRow>()
  for (const row of rows) {
    const key = dateKey(row.paidAt)
    if (!key) continue
    const current = grouped.get(key) ?? { date: key, revenue: 0, count: 0 }
    current.revenue += row.revenue
    current.count += 1
    grouped.set(key, current)
  }
  return [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date))
}

type SheetColumn = { header: string; width: number; money?: boolean; sum?: boolean }

/** Xuất .xlsx: tiêu đề, kỳ báo cáo, bảng có viền, tiền dạng 1.000.000 và dòng tổng. */
async function downloadXlsx(
  filename: string,
  title: string,
  period: string,
  columns: SheetColumn[],
  rows: Array<Array<string | number>>,
) {
  // Tải thư viện khi bấm xuất để không làm nặng trang lúc mở.
  const { default: ExcelJS } = await import("exceljs")
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet("Báo cáo")
  const lastColumn = columns.length
  const border = { style: "thin" as const, color: { argb: "FFBFC5CC" } }
  const allBorders = { top: border, left: border, bottom: border, right: border }

  sheet.columns = columns.map((column) => ({ width: column.width }))
  sheet.mergeCells(1, 1, 1, lastColumn)
  sheet.getCell(1, 1).value = `CÂY PHƯỢNG K18 · ${title.toUpperCase()}`
  sheet.getCell(1, 1).font = { bold: true, size: 14, color: { argb: "FF17345F" } }
  sheet.mergeCells(2, 1, 2, lastColumn)
  sheet.getCell(2, 1).value = `Kỳ báo cáo: ${period}`
  sheet.mergeCells(3, 1, 3, lastColumn)
  sheet.getCell(3, 1).value = `Ngày xuất: ${new Date().toLocaleString("vi-VN")}`
  sheet.getRow(3).font = { italic: true, color: { argb: "FF70767D" } }

  const header = sheet.getRow(5)
  header.values = columns.map((column) => column.header)
  header.height = 22
  header.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } }
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17345F" } }
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true }
    cell.border = allBorders
  })

  const totals: Array<string | number> = columns.map((column, index) =>
    column.sum ? rows.reduce((sum, row) => sum + Number(row[index] || 0), 0) : "",
  )
  totals[0] = "TỔNG CỘNG"
  const body = [...rows, totals]
  body.forEach((values, rowIndex) => {
    const row = sheet.getRow(6 + rowIndex)
    row.values = values
    row.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
      cell.border = allBorders
      if (columns[columnNumber - 1]?.money) cell.numFmt = "#,##0"
      if (typeof cell.value === "number") cell.alignment = { horizontal: "right" }
    })
    if (rowIndex === body.length - 1) {
      row.font = { bold: true }
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEF2F7" } }
      })
    }
  })
  sheet.views = [{ state: "frozen", ySplit: 5 }]

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

function buildFilename(tab: RevenueTab, role: "ADMIN" | "STAFF", from: string, to: string) {
  const roleLabel = role === "ADMIN" ? "admin" : "nhan-vien"
  const period = [from || "tu-dau", to || "den-nay"].join("-")
  return `bao-cao-${tab}-${roleLabel}-${period}.xlsx`
}

export default function AdminRevenueReportPage() {
  const currentUser = getAuthenticatedUser()
  const role = currentUser?.role === "STAFF" ? "STAFF" : "ADMIN"
  const isAdmin = role === "ADMIN"

  const [activeTab, setActiveTab] = useState<RevenueTab>("food")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [roomStays, setRoomStays] = useState<RoomStayRevenueRecord[]>([])
  const [foodReport, setFoodReport] = useState<FoodRevenueResponse | null>(null)
  const [ordersError, setOrdersError] = useState("")
  const [roomStaysError, setRoomStaysError] = useState("")
  const [foodReportError, setFoodReportError] = useState("")
  const [hotelReport, setHotelReport] = useState<HotelRevenueResponse | null>(null)
  const [hotelReportError, setHotelReportError] = useState("")
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [loadingRoomStays, setLoadingRoomStays] = useState(true)
  const [loadingFoodReport, setLoadingFoodReport] = useState(isAdmin)

  useEffect(() => {
    let active = true
    getOrders()
      .then((rows) => { if (active) setOrders(rows) })
      .catch((error: Error) => { if (active) setOrdersError(error.message || "Không thể tải danh sách đơn hàng.") })
      .finally(() => { if (active) setLoadingOrders(false) })

    getRoomStayRevenueRecords()
      .then((rows) => { if (active) setRoomStays(rows) })
      .catch((error: Error) => { if (active) setRoomStaysError(error.message || "Không thể tải dữ liệu lưu trú.") })
      .finally(() => { if (active) setLoadingRoomStays(false) })

    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!isAdmin) {
      setLoadingFoodReport(false)
      return
    }

    let active = true
    setLoadingFoodReport(true)
    setFoodReportError("")
    getFoodRevenueReport(fromDate || undefined, toDate || undefined)
      .then((report) => { if (active) setFoodReport(report) })
      .catch((error: Error) => {
        if (active) {
          setFoodReport(null)
          setFoodReportError(error.message || "Không thể tải báo cáo doanh thu món ăn.")
        }
      })
      .finally(() => { if (active) setLoadingFoodReport(false) })

    setHotelReportError("")
    getHotelRevenueReport(fromDate || undefined, toDate || undefined)
      .then((report) => { if (active) setHotelReport(report) })
      .catch((error: Error) => {
        if (active) {
          setHotelReport(null)
          setHotelReportError(error.message || "Không thể tải báo cáo doanh thu khách sạn.")
        }
      })

    return () => { active = false }
  }, [fromDate, toDate, isAdmin])

  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate)

  const paidOrders = useMemo(() => orders.filter((order) =>
    order.paymentStatus === "PAID" &&
    Boolean(order.paidAt) &&
    isInDateRange(order.paidAt, fromDate, toDate),
  ), [orders, fromDate, toDate])

  const paidRoomStays = useMemo(() => roomStays.filter((stay) =>
    stay.paymentStatus === "PAID" &&
    stay.status === "CHECKED_OUT" &&
    Boolean(stay.paidAt) &&
    isInDateRange(stay.paidAt, fromDate, toDate),
  ), [roomStays, fromDate, toDate])

  const derivedFoodRows = useMemo(() => groupFoodItems(paidOrders), [paidOrders])
  const apiFoodRows = useMemo(() => mapFoodRows(foodReport?.items ?? []), [foodReport])
  const foodRows = isAdmin && foodReport ? apiFoodRows : derivedFoodRows
  const foodTotal = isAdmin && foodReport
    ? numeric(foodReport.totalRevenue)
    : foodRows.reduce((total, row) => total + row.revenue, 0)

  // ADMIN lấy tổng từ API báo cáo; nhân viên (hoặc khi API lỗi) tự cộng từ danh sách lưu trú.
  const hotelTotal = useMemo(
    () => isAdmin && hotelReport
      ? numeric(hotelReport.totalRevenue)
      : paidRoomStays.reduce((total, stay) => total + numeric(stay.totalAmount), 0),
    [isAdmin, hotelReport, paidRoomStays],
  )

  const restaurantTotal = useMemo(
    () => paidOrders.reduce((total, order) => total + numeric(order.totalAmount), 0),
    [paidOrders],
  )

  // Tổng doanh thu = tiền thực thu từ đơn món + lượt lưu trú đã thanh toán.
  const grandTotal = restaurantTotal + hotelTotal

  const foodDailyRows = useMemo(() => buildDailyRows(paidOrders.map((order) => ({
    paidAt: order.paidAt,
    revenue: (order.items ?? []).reduce(
      (sum, item) => sum + numeric(item.quantity) * numeric(item.unitPrice),
      0,
    ),
  }))), [paidOrders])

  const hotelDailyRows = useMemo(() => buildDailyRows(paidRoomStays.map((stay) => ({
    paidAt: stay.paidAt,
    revenue: numeric(stay.totalAmount),
  }))), [paidRoomStays])

  const totalDailyRows = useMemo((): TotalDailyRow[] => {
    const orderDays = buildDailyRows(paidOrders.map((order) => ({
      paidAt: order.paidAt,
      revenue: numeric(order.totalAmount),
    })))
    const dates = [...new Set([...orderDays, ...hotelDailyRows].map((row) => row.date))].sort()
    return dates.map((date) => {
      const food = orderDays.find((row) => row.date === date)
      const hotel = hotelDailyRows.find((row) => row.date === date)
      return {
        date,
        food: food?.revenue ?? 0,
        hotel: hotel?.revenue ?? 0,
        revenue: (food?.revenue ?? 0) + (hotel?.revenue ?? 0),
        count: (food?.count ?? 0) + (hotel?.count ?? 0),
      }
    })
  }, [paidOrders, hotelDailyRows])

  const activeTrend: DailyRevenueRow[] = activeTab === "food"
    ? foodDailyRows
    : activeTab === "hotel"
      ? hotelDailyRows
      : totalDailyRows
  const trendMaximum = Math.max(1, ...activeTrend.map((row) => row.revenue))
  // Bảng chi tiết hiện 10 dòng mỗi trang; file Excel vẫn xuất đủ.
  const foodPager = usePagination(foodRows)
  const hotelPager = usePagination(paidRoomStays)
  const totalPager = usePagination(useMemo(() => [...totalDailyRows].reverse(), [totalDailyRows]))

  const foodQuantity = foodRows.reduce((sum, row) => sum + row.quantitySold, 0)
  const uniqueRooms = new Set(paidRoomStays.map((stay) => String(stay.roomId))).size
  const isLoadingActive = activeTab === "food"
    ? (loadingOrders || (isAdmin && loadingFoodReport))
    : activeTab === "hotel"
      ? loadingRoomStays
      : loadingOrders || loadingRoomStays

  const clearDateFilters = () => {
    setFromDate("")
    setToDate("")
  }

  const handleExport = async () => {
    const filename = buildFilename(activeTab, role, fromDate, toDate)
    const period = `${fromDate ? formatDate(fromDate) : "từ đầu"} – ${toDate ? formatDate(toDate) : "đến nay"}`
    const title = TAB_LABELS[activeTab]

    try {
      if (activeTab === "food") {
        await downloadXlsx(filename, title, period, [
          { header: "Mã món", width: 10 },
          { header: "Tên món ăn", width: 34 },
          { header: "Số lượng đã bán", width: 16, sum: true },
          { header: "Doanh thu (VNĐ)", width: 20, money: true, sum: true },
        ], foodRows.map((row) => [row.menuItemId, row.menuItemName, row.quantitySold, row.revenue]))
        return
      }

      if (activeTab === "hotel") {
        await downloadXlsx(filename, title, period, [
          { header: "Mã lưu trú", width: 12 },
          { header: "Mã phòng", width: 12 },
          { header: "Tên phòng", width: 26 },
          { header: "Ngày nhận phòng", width: 16 },
          { header: "Ngày trả phòng", width: 16 },
          { header: "Ngày thanh toán", width: 16 },
          { header: "Số đêm", width: 10, sum: true },
          { header: "Phương thức thanh toán", width: 22 },
          { header: "Doanh thu (VNĐ)", width: 20, money: true, sum: true },
        ], paidRoomStays.map((stay) => [
          stay.id,
          stay.room?.code || stay.roomId,
          stay.room?.name || `Phòng #${stay.roomId}`,
          formatDate(stay.checkInAt),
          formatDate(stay.checkOutAt),
          formatDate(stay.paidAt),
          nightsBetween(stay.checkInAt, stay.checkOutAt),
          formatPaymentMethod(stay.paymentMethod),
          numeric(stay.totalAmount),
        ]))
        return
      }

      await downloadXlsx(filename, title, period, [
        { header: "Ngày thanh toán", width: 18 },
        { header: "Món ăn (VNĐ)", width: 20, money: true, sum: true },
        { header: "Khách sạn (VNĐ)", width: 20, money: true, sum: true },
        { header: "Tổng doanh thu (VNĐ)", width: 22, money: true, sum: true },
      ], totalDailyRows.map((row) => [formatDate(row.date), row.food, row.hotel, row.revenue]))
    } catch (err) {
      window.alert(err instanceof Error ? `Không thể xuất file Excel: ${err.message}` : "Không thể xuất file Excel.")
    }
  }

  const dataNotice = activeTab === "food" && !isAdmin
    ? "Doanh thu món ăn được tính từ các đơn hàng đã thanh toán."
    : activeTab === "food" && isAdmin && foodReportError
      ? "Chưa tải được báo cáo món ăn. Đang tạm tính từ các đơn hàng đã thanh toán."
      : activeTab === "hotel" && isAdmin && hotelReportError
        ? "Chưa tải được báo cáo khách sạn. Đang tạm tính từ các lượt lưu trú đã thanh toán."
        : activeTab === "hotel"
        ? "Doanh thu khách sạn được tính từ lượt lưu trú đã trả phòng và thanh toán thành công."
        : activeTab === "restaurant"
          ? "Tổng doanh thu = tiền thực thu từ đơn món ăn (đã trừ ưu đãi) + tiền phòng đã thanh toán."
          : "Số liệu chỉ bao gồm các giao dịch đã thanh toán thành công."

  return (
    <AdminRoomLayout
      eyebrow="BÁO CÁO DOANH THU"
      title="Báo cáo doanh thu"
      subtitle={isAdmin
        ? "Theo dõi doanh thu món ăn, dịch vụ khách sạn và tổng doanh thu."
        : "Xem doanh thu phục vụ công việc theo dõi hoạt động kinh doanh."}
      primaryAction={(
        <button className="admin-primary-button admin-revenue-export" type="button" onClick={() => void handleExport()}>
          <span aria-hidden="true">⇩</span> Xuất báo cáo Excel
        </button>
      )}
    >
      <section className="admin-revenue-tabs" aria-label="Chọn loại báo cáo doanh thu">
        {(Object.keys(TAB_LABELS) as RevenueTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`admin-revenue-tab ${activeTab === tab ? "active" : ""}`}
            aria-pressed={activeTab === tab}
            onClick={() => setActiveTab(tab)}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </section>

      <section className="admin-room-panel admin-revenue-filter-panel">
        <div className="admin-revenue-filter-grid">
          <label>
            <span>TỪ NGÀY</span>
            <DateField
              value={fromDate}
              max={toDate || undefined}
              onChange={setFromDate}
              aria-label="Ngày bắt đầu báo cáo"
            />
          </label>
          <label>
            <span>ĐẾN NGÀY</span>
            <DateField
              value={toDate}
              min={fromDate || undefined}
              onChange={setToDate}
              aria-label="Ngày kết thúc báo cáo"
            />
          </label>
          <button className="admin-secondary-button" type="button" onClick={clearDateFilters}>
            Xóa bộ lọc ngày
          </button>
        </div>
        {invalidDateRange && (
          <p className="admin-revenue-error">Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.</p>
        )}
      </section>

      <div className="admin-revenue-data-note" role="note">
        <span aria-hidden="true">ⓘ</span>
        <p>{dataNotice}</p>
      </div>

      {activeTab !== "hotel" && ordersError && (
        <div className="admin-room-form-notice error">Không thể tải đơn hàng: {adminMessage(ordersError)}</div>
      )}
      {activeTab !== "food" && roomStaysError && (
        <div className="admin-room-form-notice error">Không thể tải lượt lưu trú: {adminMessage(roomStaysError)}</div>
      )}

      <section className="admin-room-stats admin-revenue-stats">
        {activeTab === "food" && (
          <>
            <article>
              <span>TỔNG DOANH THU MÓN ĂN</span>
              <strong>{formatMoney(foodTotal)}</strong>
              <small>Theo giá món của đơn đã thanh toán, chưa trừ ưu đãi</small>
            </article>
            <article>
              <span>TỔNG SỐ PHẦN ĐÃ BÁN</span>
              <strong>{new Intl.NumberFormat("vi-VN").format(foodQuantity)}</strong>
              <small>Tổng số lượng các món ăn</small>
            </article>
            <article>
              <span>SỐ MÓN CÓ PHÁT SINH</span>
              <strong>{foodRows.length}</strong>
              <small>Các món có doanh thu trong kỳ</small>
            </article>
          </>
        )}
        {activeTab === "hotel" && (
          <>
            <article>
              <span>TỔNG DOANH THU KHÁCH SẠN</span>
              <strong>{formatMoney(hotelTotal)}</strong>
              <small>Chỉ tính lượt lưu trú đã thanh toán</small>
            </article>
            <article>
              <span>LƯỢT LƯU TRÚ ĐÃ THANH TOÁN</span>
              <strong>{paidRoomStays.length}</strong>
              <small>Đã trả phòng và thanh toán</small>
            </article>
            <article>
              <span>SỐ PHÒNG CÓ DOANH THU</span>
              <strong>{uniqueRooms}</strong>
              <small>Số phòng khác nhau phát sinh doanh thu</small>
            </article>
          </>
        )}
        {activeTab === "restaurant" && (
          <>
            <article>
              <span>TỔNG DOANH THU</span>
              <strong>{formatMoney(grandTotal)}</strong>
              <small>Món ăn + khách sạn đã thanh toán</small>
            </article>
            <article>
              <span>MÓN ĂN (THỰC THU)</span>
              <strong>{formatMoney(restaurantTotal)}</strong>
              <small>{paidOrders.length} đơn đã thanh toán, đã trừ ưu đãi</small>
            </article>
            <article>
              <span>KHÁCH SẠN</span>
              <strong>{formatMoney(hotelTotal)}</strong>
              <small>{paidRoomStays.length} lượt lưu trú đã thanh toán</small>
            </article>
          </>
        )}
      </section>

      <section className={`admin-room-panel admin-revenue-trend-panel${activeTrend.length === 0 ? " is-empty" : ""}`}>
        <div className="admin-revenue-section-heading">
          <div>
            <p>THỐNG KÊ THEO NGÀY</p>
            <h2>{TAB_LABELS[activeTab]}</h2>
          </div>
          <span>{activeTrend.length} ngày có phát sinh</span>
        </div>
        {activeTrend.length === 0 ? (
          <div className="admin-room-empty">
            <strong>Chưa có dữ liệu doanh thu trong khoảng thời gian này</strong>
            <span>Thử chọn khoảng ngày khác hoặc kiểm tra các giao dịch đã thanh toán.</span>
          </div>
        ) : (
          <div className="admin-revenue-bars">
            {activeTrend.slice(-14).reverse().map((row) => (
              <div className="admin-revenue-bar-row" key={row.date}>
                <span>{formatDate(row.date)}</span>
                <div className="admin-revenue-bar-track">
                  <div className="admin-revenue-bar-fill" style={{ width: `${Math.max(2, row.revenue / trendMaximum * 100)}%` }} />
                </div>
                <strong>{formatMoney(row.revenue)}</strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="admin-room-panel admin-revenue-table-panel">
        <div className="admin-revenue-section-heading">
          <div>
            <p>CHI TIẾT BÁO CÁO</p>
            <h2>{TAB_LABELS[activeTab]}</h2>
          </div>
          <span>
            {activeTab === "food"
              ? `${foodRows.length} món ăn`
              : activeTab === "hotel"
                ? `${paidRoomStays.length} lượt lưu trú`
                : `${totalDailyRows.length} ngày`}
          </span>
        </div>
        {isLoadingActive ? (
          <div className="admin-room-empty"><strong>Đang tải dữ liệu doanh thu...</strong></div>
        ) : invalidDateRange ? (
          <div className="admin-room-empty"><strong>Khoảng ngày không hợp lệ</strong></div>
        ) : activeTab === "food" ? (
          foodRows.length === 0 ? (
            <div className="admin-room-empty"><strong>Chưa có doanh thu món ăn trong kỳ</strong></div>
          ) : (
            <>
            <div className="admin-room-table-wrap">
              <table className="admin-room-table admin-revenue-table">
                <thead><tr><th>Món ăn</th><th>Số lượng đã bán</th><th>Doanh thu</th></tr></thead>
                <tbody>
                  {foodPager.pageRows.map((row) => (
                    <tr key={row.menuItemId}>
                      <td><strong>{row.menuItemName}</strong><small className="admin-order-cell-subtext">Mã món: {row.menuItemId}</small></td>
                      <td>{new Intl.NumberFormat("vi-VN").format(row.quantitySold)}</td>
                      <td><strong className="admin-revenue-money">{formatMoney(row.revenue)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
              <AdminPagination {...foodPager} />
            </>
          )
        ) : activeTab === "hotel" ? (
          paidRoomStays.length === 0 ? (
            <div className="admin-room-empty"><strong>Chưa có doanh thu khách sạn trong kỳ</strong></div>
          ) : (
            <>
            <div className="admin-room-table-wrap">
              <table className="admin-room-table admin-revenue-table">
                <thead><tr><th>Lượt lưu trú</th><th>Phòng</th><th>Nhận phòng</th><th>Trả phòng</th><th>Thanh toán</th><th>Số đêm</th><th>Doanh thu</th></tr></thead>
                <tbody>
                  {hotelPager.pageRows.map((stay) => (
                    <tr key={String(stay.id)}>
                      <td><strong>#{stay.id}</strong></td>
                      <td><strong>{stay.room?.name || `Phòng #${stay.roomId}`}</strong><small className="admin-order-cell-subtext">{stay.room?.code || `ID ${stay.roomId}`}</small></td>
                      <td>{formatDate(stay.checkInAt)}</td>
                      <td>{formatDate(stay.checkOutAt)}</td>
                      <td>{formatDate(stay.paidAt)}<small className="admin-order-cell-subtext">{formatPaymentMethod(stay.paymentMethod)}</small></td>
                      <td>{nightsBetween(stay.checkInAt, stay.checkOutAt)}</td>
                      <td><strong className="admin-revenue-money">{formatMoney(numeric(stay.totalAmount))}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
              <AdminPagination {...hotelPager} />
            </>
          )
        ) : totalDailyRows.length === 0 ? (
          <div className="admin-room-empty"><strong>Chưa có doanh thu trong kỳ</strong></div>
        ) : (
          <>
          <div className="admin-room-table-wrap">
            <table className="admin-room-table admin-revenue-table">
              <thead><tr><th>Ngày thanh toán</th><th>Món ăn</th><th>Khách sạn</th><th>Tổng doanh thu</th></tr></thead>
              <tbody>
                {totalPager.pageRows.map((row) => (
                  <tr key={row.date}>
                    <td><strong>{formatDate(row.date)}</strong></td>
                    <td>{formatMoney(row.food)}</td>
                    <td>{formatMoney(row.hotel)}</td>
                    <td><strong className="admin-revenue-money">{formatMoney(row.revenue)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            <AdminPagination {...totalPager} />
          </>
        )}
      </section>

      <p className="admin-revenue-footnote">
        Báo cáo tính theo thời điểm thanh toán và chỉ gồm các giao dịch đã thanh toán.
      </p>
    </AdminRoomLayout>
  )
}

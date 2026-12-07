import { useState, type ReactNode } from "react"
import { BedDouble, Utensils, ClipboardList, ChartNoAxesCombined, CalendarDays, ContactRound, Phone, Images, Star, BriefcaseBusiness, Tags, ArrowUpRight, ChevronDown, LogOut, Menu, X, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { routes } from "@/app/config/routes"
import { getAuthenticatedUser, logoutAdmin } from "@/app/utils/adminAuth"

interface AdminRoomLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  primaryAction?: ReactNode
  eyebrow?: string
}

export default function AdminRoomLayout({
  title,
  subtitle,
  children,
  primaryAction,
  eyebrow = "QUẢN LÝ PHÒNG",
}: AdminRoomLayoutProps) {
  const path = window.location.pathname.replace(/\/+$/, "") || "/"
  const currentUser = getAuthenticatedUser()
  const isStaff = currentUser?.role === "STAFF"
  const portalHome = isStaff ? routes.adminOrders : routes.adminRooms
  const [navOpen, setNavOpen] = useState(false)

  return (
    <div className="admin-room-app">
      <aside className="admin-room-sidebar">
        <a className="admin-room-brand" href={portalHome}>
          <span>CP</span>
          <div>
            <strong>Cây Phượng K18</strong>
            <small>{isStaff ? "Khu vực nhân viên" : "Quản trị hệ thống"}</small>
          </div>
        </a>

        <Button className="admin-mobile-menu" variant="ghost" size="icon" aria-label={navOpen ? "Đóng menu quản trị" : "Mở menu quản trị"} aria-expanded={navOpen} aria-controls="admin-navigation" onClick={() => setNavOpen(!navOpen)}>
          {navOpen ? <X /> : <Menu />}
        </Button>
        <nav id="admin-navigation" className={`admin-room-nav${navOpen ? " is-open" : ""}`} aria-label="Điều hướng quản trị">
          {!isStaff && (
            <>
              <p>VẬN HÀNH</p>
              <a
                className={path === routes.adminRooms ? "active" : ""}
                href={routes.adminRooms}
              >
                <BedDouble aria-hidden="true" /> Danh sách phòng
              </a>
            </>
          )}

          {isStaff && <p>VẬN HÀNH</p>}
          <a
            className={path === routes.adminMenu ? "active" : ""}
            href={routes.adminMenu}
          >
            <Utensils aria-hidden="true" /> Quản lý thực đơn
          </a>

          <a
            className={path === routes.adminOrders ? "active" : ""}
            href={routes.adminOrders}
          >
            <ClipboardList aria-hidden="true" /> Quản lý đơn hàng
          </a>

          <a
            className={path === routes.adminRevenueReports ? "active" : ""}
            href={routes.adminRevenueReports}
          >
            <ChartNoAxesCombined aria-hidden="true" /> Báo cáo doanh thu
          </a>

          {isStaff && (
            <>
              <p>TUYỂN DỤNG</p>
              <a
                className={path === routes.adminRecruitments ? "active" : ""}
                href={routes.adminRecruitments}
              >
                <BriefcaseBusiness aria-hidden="true" /> Danh sách tuyển dụng
              </a>
            </>
          )}

          {!isStaff && (
            <>
              <p>TIẾP NHẬN</p>
              <a
                className={path === routes.adminTableBookings ? "active" : ""}
                href={routes.adminTableBookings}
              >
                <CalendarDays aria-hidden="true" /> Tiếp nhận đặt bàn
              </a>
              <a
                className={path === routes.adminRoomBookings ? "active" : ""}
                href={routes.adminRoomBookings}
              >
                <BedDouble aria-hidden="true" /> Tiếp nhận đặt phòng
              </a>
              <a
                className={path === routes.adminWalkIns ? "active" : ""}
                href={routes.adminWalkIns}
              >
                <ContactRound aria-hidden="true" /> Tiếp nhận khách vãng lai
              </a>
              <a
                className={path === routes.adminContact ? "active" : ""}
                href={routes.adminContact}
              >
                <Phone aria-hidden="true" /> Thông tin liên hệ
              </a>

              <p>NỘI DUNG WEBSITE</p>
              <a
                className={path === routes.adminGallery ? "active" : ""}
                href={routes.adminGallery}
              >
                <Images aria-hidden="true" /> Quản lý hình ảnh
              </a>

              <a
                className={path === routes.adminReviews ? "active" : ""}
                href={routes.adminReviews}
              >
                <Star aria-hidden="true" /> Quản lý feedback
              </a>

              <a
                className={
                  path === routes.adminRecruitments ||
                  path === routes.adminRecruitmentCreate ||
                  path === routes.adminRecruitmentEdit
                    ? "active"
                    : ""
                }
                href={routes.adminRecruitments}
              >
                <BriefcaseBusiness aria-hidden="true" /> Danh sách tuyển dụng
              </a>

              <a
                className={path === routes.adminPromotions ? "active" : ""}
                href={routes.adminPromotions}
              >
                <Tags aria-hidden="true" /> Quản lý khuyến mãi
              </a>
            </>
          )}

          <details className="admin-website-links">
          <summary>Xem website <ChevronDown aria-hidden="true" /></summary>
          <a href={routes.rooms}>
            <ArrowUpRight aria-hidden="true" /> Xem trang phòng
          </a>
          <a href={routes.menu}>
            <ArrowUpRight aria-hidden="true" /> Xem trang thực đơn
          </a>
          <a href={routes.contact}>
            <ArrowUpRight aria-hidden="true" /> Xem trang liên hệ
          </a>
          <a href={routes.careers}>
            <ArrowUpRight aria-hidden="true" /> Xem trang tuyển dụng
          </a>
          <a href={routes.offers}>
            <ArrowUpRight aria-hidden="true" /> Xem trang ưu đãi
          </a>
          </details>
        </nav>

        <Button
          variant="ghost"
          className="admin-room-logout"
          type="button"
          onClick={() => {
            logoutAdmin()
            window.location.href = routes.adminLogin
          }}
        >
          <LogOut aria-hidden="true" /> Đăng xuất
        </Button>
      </aside>

      <main className="admin-room-main">
        <div className="admin-workspace-bar">
          <span>Cây Phượng K18 <span aria-hidden="true">/</span> {isStaff ? "Nhân viên" : "Quản trị"}</span>
          <div className="admin-workspace-user"><UserRound aria-hidden="true" /><strong>{currentUser?.full_name || currentUser?.username}</strong></div>
        </div>
        <header className="admin-room-topbar">
          <div>
            <p className="admin-room-eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {primaryAction && <div>{primaryAction}</div>}
        </header>
        {children}
      </main>
    </div>
  )
}

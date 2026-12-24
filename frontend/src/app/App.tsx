// @ts-nocheck -- imported legacy code written for looser compiler settings
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react"
import LanguageContext, { type Language } from "@/app/i18n/LanguageContext"
import usePageTranslation from "@/app/hooks/usePageTranslation"
import { routes } from "@/app/config/routes"
import HomePage from "@/app/pages/HomePage"
import RoomsPage from "@/app/pages/RoomsPage"
import BookingPage from "@/app/pages/BookingPage"
import MenuPage from "@/app/pages/MenuPage"
import AboutPage from "@/app/pages/AboutPage"
import CareersPage from "@/app/pages/CareersPage"
import CareerDetailPage from "@/app/pages/CareerDetailPage"
import ContactPage from "@/app/pages/ContactPage"
import ReviewPage from "@/app/pages/ReviewPage"
import OffersPage from "@/app/pages/OffersPage"
import OfferDetailPage from "@/app/pages/OfferDetailPage"
import RoomDetailPage from "@/app/pages/RoomDetailPage"
import MenuDetailPage from "@/app/pages/MenuDetailPage"
import NotFoundPage from "@/app/pages/NotFoundPage"
import { getAuthenticatedUser, isAdminAuthenticated } from "@/app/utils/adminAuth"

// Trang quản trị chỉ tải khi mở /admin, để khách không phải tải kèm.
const AdminRoomsPage = lazy(() => import("@/app/pages/admin/AdminRoomsPage"))
const AdminRoomCreatePage = lazy(() => import("@/app/pages/admin/AdminRoomCreatePage"))
const AdminRoomEditPage = lazy(() => import("@/app/pages/admin/AdminRoomEditPage"))
const AdminMenuPage = lazy(() => import("@/app/pages/admin/AdminMenuPage"))
const AdminOrdersPage = lazy(() => import("@/app/pages/admin/AdminOrdersPage"))
const AdminRevenueReportPage = lazy(() => import("@/app/pages/admin/AdminRevenueReportPage"))
const AdminReviewsPage = lazy(() => import("@/app/pages/admin/AdminReviewsPage"))
const AdminGalleryPage = lazy(() => import("@/app/pages/admin/AdminGalleryPage"))
const AdminRoomBookingRequestsPage = lazy(() => import("@/app/pages/admin/AdminRoomBookingRequestsPage"))
const AdminTableBookingRequestsPage = lazy(() => import("@/app/pages/admin/AdminTableBookingRequestsPage"))
const AdminContactPage = lazy(() => import("@/app/pages/admin/AdminContactPage"))
const AdminLoginPage = lazy(() => import("@/app/pages/admin/AdminLoginPage"))
const AdminRecruitmentsPage = lazy(() => import("@/app/pages/admin/AdminRecruitmentsPage"))
const AdminRecruitmentCreatePage = lazy(() => import("@/app/pages/admin/AdminRecruitmentCreatePage"))
const AdminRecruitmentEditPage = lazy(() => import("@/app/pages/admin/AdminRecruitmentEditPage"))
const AdminPromotionsPage = lazy(() => import("@/app/pages/admin/AdminPromotionsPage"))

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    const savedLanguage = window.localStorage.getItem("language")
    return savedLanguage === "en" ? "en" : "vi"
  })

  usePageTranslation(language)

  const toggleLanguage = () => {
    setLanguage((currentLanguage) => {
      const nextLanguage = currentLanguage === "vi" ? "en" : "vi"
      window.localStorage.setItem("language", nextLanguage)
      return nextLanguage
    })
  }

  const path = window.location.pathname.replace(/\/+$/, "") || "/"
  const requestedAdminPath = `${path}${window.location.search}`
  const loginQuery = new URLSearchParams(window.location.search)
  const loginRedirect = loginQuery.get("redirect")
  const safeLoginRedirect =
    loginRedirect?.startsWith("/") && !loginRedirect.startsWith("//")
      ? loginRedirect
      : undefined

  useEffect(() => {
    const titles: Record<string, string> = {
      [routes.home]: "Trang chủ",
      [routes.rooms]: "Phòng",
      [routes.booking]: "Đặt phòng",
      [routes.menu]: "Ẩm thực",
      [routes.offers]: "Ưu đãi",
      [routes.about]: "Câu chuyện",
      [routes.careers]: "Tuyển dụng",
      [routes.careerDetail]: "Chi tiết tuyển dụng",
      [routes.contact]: "Liên hệ",
      [routes.review]: "Đánh giá dịch vụ",
      [routes.admin]: "Quản trị",
      [routes.adminLogin]: "Đăng nhập quản trị",
      [routes.adminRooms]: "Quản lý phòng",
      [routes.adminRoomCreate]: "Thêm phòng",
      [routes.adminRoomEdit]: "Sửa phòng",
      [routes.adminMenu]: "Quản lý thực đơn",
      [routes.adminOrders]: "Quản lý đơn hàng",
      [routes.adminRevenueReports]: "Báo cáo doanh thu",
      [routes.adminReviews]: "Quản lý đánh giá",
      [routes.adminTableBookings]: "Tiếp nhận đặt bàn",
      [routes.adminRoomBookings]: "Tiếp nhận đặt phòng",
      [routes.adminWalkIns]: "Tiếp nhận khách vãng lai",
      [routes.adminContact]: "Quản lý liên hệ",
      [routes.adminGallery]: "Quản lý hình ảnh",
      [routes.adminRecruitments]: "Quản lý tuyển dụng",
      [routes.adminRecruitmentCreate]: "Thêm tuyển dụng",
      [routes.adminRecruitmentEdit]: "Sửa tuyển dụng",
      [routes.adminPromotions]: "Quản lý khuyến mãi",
    }

    let title = titles[path]

    if (path === "/phong/chi-tiet") title = "Chi tiết phòng"
    if (path === "/menu/chi-tiet") title = "Chi tiết món ăn"
    if (path === "/uu-dai/chi-tiet") title = "Chi tiết ưu đãi"
    const knownRoutes = new Set([
      ...Object.values(routes),
      "/phong/chi-tiet",
      "/menu/chi-tiet",
      "/uu-dai/chi-tiet",
    ])
    if (!knownRoutes.has(path)) title = "Không tìm thấy trang"

    document.title = `${title ?? "Cây Phượng K18"} | Cây Phượng K18`
  }, [path])
  const isAdminPage = path === routes.admin || path.startsWith("/admin/")
  const knownAdminPaths = new Set(
    Object.entries(routes)
      .filter(([key]) => key.startsWith("admin"))
      .map(([, route]) => route),
  )
  const authenticatedUser = getAuthenticatedUser()

  let page: ReactNode

  // Trang đăng nhập được phép truy cập khi chưa đăng nhập.
  if (path === routes.adminLogin) {
    page = (
      <AdminLoginPage
        redirectTo={safeLoginRedirect}
        sessionExpired={loginQuery.get("session") === "expired"}
      />
    )
  }
  // Chặn toàn bộ khu vực /admin nếu chưa đăng nhập.
  else if (isAdminPage && !isAdminAuthenticated()) {
    page = <AdminLoginPage redirectTo={requestedAdminPath} />
  }
  // Đường dẫn quản trị không tồn tại cũng dùng trang 404.
  else if (isAdminPage && !knownAdminPaths.has(path)) {
    page = <NotFoundPage />
  }
  // Theo phân quyền hiện tại, STAFF dùng quản lý thực đơn và đơn hàng.
  // Các chức năng thuộc Product Backlog của ADMIN vẫn được giới hạn cho ADMIN.
  else if (
    isAdminPage &&
    authenticatedUser?.role === "STAFF" &&
    ![routes.adminMenu, routes.adminOrders, routes.adminRevenueReports, routes.adminRecruitments].some((allowedPath) => allowedPath === path)
  ) {
    page = <AdminOrdersPage />
  }
  // /admin là trang gốc quản trị -> vào danh sách phòng.
  else if (path === routes.admin) {
    page = <AdminRoomsPage />
  }
  // Sprint 1
  else if (path === routes.adminRoomCreate) {
    page = <AdminRoomCreatePage />
  }
  else if (path === routes.adminRoomEdit) {
    page = <AdminRoomEditPage />
  }
  else if (path === routes.adminRooms) {
    page = <AdminRoomsPage />
  }
  // Thực đơn
  else if (path === routes.adminMenu) {
    page = <AdminMenuPage />
  }
  // Đơn hàng
  else if (path === routes.adminOrders) {
    page = <AdminOrdersPage />
  }
  // Báo cáo doanh thu (ADMIN và STAFF)
  else if (path === routes.adminRevenueReports) {
    page = <AdminRevenueReportPage />
  }
  // Đánh giá khách hàng
  else if (path === routes.adminGallery) {
    page = <AdminGalleryPage />
  }
  else if (path === routes.adminReviews) {
    page = <AdminReviewsPage />
  }
  // Tiếp nhận yêu cầu đặt bàn từ form Liên hệ
  else if (path === routes.adminTableBookings) {
    page = <AdminTableBookingRequestsPage />
  }
  // Sprint 2
  else if (path === routes.adminRoomBookings) {
    page = <AdminRoomBookingRequestsPage />
  }
  // Khách vãng lai đã gộp vào Tiếp nhận đặt phòng (mở sẵn tab Khách vãng lai).
  else if (path === routes.adminWalkIns) {
    page = <AdminRoomBookingRequestsPage />
  }
  else if (path === routes.adminContact) {
    page = <AdminContactPage />
  }
  // Tuyển dụng
  else if (path === routes.adminRecruitmentCreate) {
    page = <AdminRecruitmentCreatePage />
  }
  else if (path === routes.adminRecruitmentEdit) {
    page = <AdminRecruitmentEditPage />
  }
  else if (path === routes.adminRecruitments) {
    page = <AdminRecruitmentsPage />
  }
  // Sprint 4 · Khuyến mãi
  else if (path === routes.adminPromotions) {
    page = <AdminPromotionsPage />
  }
  // Trang chủ
  else if (path === routes.home) {
    page = <HomePage />
  }
  // Khách hàng
  else if (path === "/phong/chi-tiet") {
    page = <RoomDetailPage />
  }
  else if (path === "/menu/chi-tiet") {
    page = <MenuDetailPage />
  }
  else if (path === "/uu-dai/chi-tiet") {
    page = <OfferDetailPage />
  }
  else if (path === routes.rooms) {
    page = <RoomsPage />
  }
  else if (path === routes.booking) {
    page = <BookingPage />
  }
  else if (path === routes.menu) {
    page = <MenuPage />
  }
  else if (path === routes.about) {
    page = <AboutPage />
  }
  else if (path === routes.careerDetail) {
    page = <CareerDetailPage />
  }
  else if (path === routes.careers) {
    page = <CareersPage />
  }
  else if (path === routes.contact) {
    page = <ContactPage />
  }
  else if (path === routes.review) {
    page = <ReviewPage />
  }
  else if (path === routes.offers) {
    page = <OffersPage />
  }
  else {
    page = <NotFoundPage />
  }

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage }}>
      <Suspense fallback={null}>{page}</Suspense>
    </LanguageContext.Provider>
  )
}

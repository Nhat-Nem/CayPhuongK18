import { createFileRoute } from "@tanstack/react-router";
import LegacyApp from "@/app/App";

// Every other path is resolved by the original site's own router (including its 404 page).
export const Route = createFileRoute("/$")({
  head: ({ params }) => {
    const pages: Record<string, string> = { phong: "Phòng nghỉ", menu: "Ẩm thực", "lien-he": "Liên hệ", "uu-dai": "Ưu đãi", "ve-chung-toi": "Câu chuyện", "tuyen-dung": "Tuyển dụng", "danh-gia": "Đánh giá", "dat-phong": "Đặt phòng" }
    const path = params._splat || ""
    const title = `${pages[path] || path.split("/").filter(Boolean).join(" · ") || "Thông tin"} — Cây Phượng K18`
    const description = `Thông tin ${pages[path]?.toLocaleLowerCase("vi") || "dịch vụ"} tại nhà hàng và Homestay Cây Phượng K18, Tây Ninh.`
    return { meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ] }
  },
  ssr: false,
  component: LegacyApp,
});

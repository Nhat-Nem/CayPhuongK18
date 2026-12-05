import { createFileRoute } from "@tanstack/react-router";
import LegacyApp from "@/app/App";

// The original site routes on window.location, so it renders in the browser only.
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Cây Phượng K18 — Nhà hàng & Homestay Tây Ninh" },
    { name: "description", content: "Khám phá ẩm thực Tây Ninh, không gian nghỉ ngơi và đặt bàn tại Cây Phượng K18." },
    { property: "og:title", content: "Cây Phượng K18 — Nhà hàng & Homestay Tây Ninh" },
    { property: "og:description", content: "Khám phá ẩm thực và không gian nghỉ ngơi tại Cây Phượng K18." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  ssr: false,
  component: LegacyApp,
});

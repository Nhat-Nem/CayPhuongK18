import { apiRequest, apiRequestAll } from "@/app/services/api"

/** Khớp với GalleryImage entity của backend (bảng gallery_images). */
export type GalleryImage = {
  id: string
  imageBase64: string
  caption: string | null
  isActive: boolean
  displayOrder: number
}

export type GalleryPayload = {
  imageBase64?: string
  caption?: string
  isActive?: boolean
  displayOrder?: number
}

const GALLERY_API_PATH = "/api/v1/gallery"

/** Ảnh đang bật hiển thị, sắp theo thứ tự, cho trang khách. */
export function getPublicGallery() {
  return apiRequestAll<GalleryImage>(GALLERY_API_PATH)
}

/** Toàn bộ ảnh, kể cả ảnh đang ẩn (chỉ ADMIN). */
export function getAdminGallery() {
  return apiRequestAll<GalleryImage>(`${GALLERY_API_PATH}/admin`)
}

export function createGalleryImage(payload: GalleryPayload) {
  return apiRequest<GalleryImage>(GALLERY_API_PATH, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function updateGalleryImage(id: string, payload: GalleryPayload) {
  return apiRequest<GalleryImage>(`${GALLERY_API_PATH}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export function deleteGalleryImage(id: string) {
  return apiRequest<{ message: string }>(`${GALLERY_API_PATH}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}

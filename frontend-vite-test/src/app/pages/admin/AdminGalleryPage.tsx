import { adminMessage } from "@/app/components/admin/adminMessage"
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import AdminFormModal from "@/app/components/admin/AdminFormModal"
import AdminPagination, { usePagination } from "@/app/components/admin/AdminPagination"
import AdminRoomLayout from "@/app/components/admin/AdminRoomLayout"
import {
  createGalleryImage,
  deleteGalleryImage,
  getAdminGallery,
  updateGalleryImage,
  type GalleryImage,
} from "@/app/services/galleryApi"
import { fileToMenuImage } from "@/app/utils/menuImage"

const EMPTY_FORM = { imageBase64: "", caption: "", displayOrder: 0, isActive: true }

export default function AdminGalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)
  const [processingImage, setProcessingImage] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const pager = usePagination(images)

  const load = async () => {
    setError("")
    try {
      setImages(await getAdminGallery())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải danh sách hình ảnh.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const openCreate = () => {
    setEditingId(null)
    // Ảnh mới mặc định xếp cuối.
    setForm({ ...EMPTY_FORM, displayOrder: images.reduce((max, image) => Math.max(max, image.displayOrder + 1), 0) })
    setFormError("")
    setOpen(true)
  }

  const openEdit = (image: GalleryImage) => {
    setEditingId(image.id)
    setForm({
      imageBase64: image.imageBase64,
      caption: image.caption ?? "",
      displayOrder: image.displayOrder,
      isActive: image.isActive,
    })
    setFormError("")
    setOpen(true)
  }

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setProcessingImage(true)
    setFormError("")
    try {
      const imageBase64 = await fileToMenuImage(file)
      setForm((current) => ({ ...current, imageBase64 }))
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Không thể xử lý ảnh đã chọn.")
    } finally {
      setProcessingImage(false)
      event.target.value = ""
    }
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!form.imageBase64) {
      setFormError("Vui lòng chọn ảnh.")
      return
    }
    setSaving(true)
    setFormError("")
    const payload = { ...form, caption: form.caption.trim(), displayOrder: Math.max(0, Math.trunc(form.displayOrder)) }
    try {
      if (editingId) await updateGalleryImage(editingId, payload)
      else await createGalleryImage(payload)
      setOpen(false)
      setNotice(editingId ? "Đã cập nhật hình ảnh." : "Đã thêm hình ảnh mới.")
      await load()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Không thể lưu hình ảnh.")
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (image: GalleryImage) => {
    setError("")
    try {
      await updateGalleryImage(image.id, { isActive: !image.isActive })
      setNotice(image.isActive ? "Đã ẩn ảnh khỏi trang chủ." : "Ảnh đã hiển thị trên trang chủ.")
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật hình ảnh.")
    }
  }

  const remove = async (image: GalleryImage) => {
    if (!window.confirm("Xóa ảnh này? Không thể hoàn tác.")) return
    setError("")
    try {
      await deleteGalleryImage(image.id)
      setNotice("Đã xóa hình ảnh.")
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa hình ảnh.")
    }
  }

  const activeCount = images.filter((image) => image.isActive).length

  return (
    <AdminRoomLayout
      eyebrow="HÌNH ẢNH"
      title="Quản lý hình ảnh"
      subtitle="Cập nhật ảnh không gian nhà hàng và homestay hiển thị ở mục “Không gian & ẩm thực” trên trang chủ."
      primaryAction={(
        <button className="admin-primary-button" type="button" onClick={openCreate}>
          ＋ Thêm ảnh
        </button>
      )}
    >
      <section className="admin-room-stats admin-review-stats">
        <article>
          <span>TỔNG ẢNH</span>
          <strong>{images.length}</strong>
          <small>Tổng số ảnh đã tải lên</small>
        </article>
        <article>
          <span>ĐANG HIỂN THỊ</span>
          <strong>{activeCount}</strong>
          <small>Xuất hiện trên trang chủ</small>
        </article>
        <article>
          <span>ĐANG ẨN</span>
          <strong>{images.length - activeCount}</strong>
          <small>Không hiện cho khách</small>
        </article>
      </section>

      {error && <div className="admin-room-form-notice error" role="alert">⚠ {adminMessage(error)}</div>}
      {notice && <div className="admin-review-notice" role="status">✓ {notice}</div>}

      <section className="admin-room-panel">
        {loading ? (
          <div className="admin-room-empty"><strong>Đang tải hình ảnh...</strong></div>
        ) : images.length === 0 ? (
          <div className="admin-room-empty">
            <strong>Chưa có hình ảnh nào</strong>
            <span>Nhấn “Thêm ảnh” để đưa ảnh không gian lên trang chủ.</span>
          </div>
        ) : (
          <>
            <div className="admin-gallery-grid">
              {pager.pageRows.map((image) => (
                <article className={`admin-gallery-card${image.isActive ? "" : " is-hidden"}`} key={image.id}>
                  <img src={image.imageBase64} alt={image.caption || "Ảnh không gian Cây Phượng K18"} loading="lazy" />
                  <div className="admin-gallery-card-body">
                    <strong>{image.caption || "Chưa có chú thích"}</strong>
                    <small>
                      Thứ tự {image.displayOrder} · {image.isActive ? "Đang hiển thị" : "Đang ẩn"}
                    </small>
                  </div>
                  <div className="admin-gallery-card-actions">
                    <button className="admin-secondary-button" type="button" onClick={() => openEdit(image)}>Sửa</button>
                    <button className="admin-secondary-button" type="button" onClick={() => void toggleActive(image)}>
                      {image.isActive ? "Ẩn" : "Hiện"}
                    </button>
                    <button className="admin-icon-button danger" type="button" onClick={() => void remove(image)} title="Xóa ảnh" aria-label="Xóa ảnh">⌫</button>
                  </div>
                </article>
              ))}
            </div>
            <AdminPagination {...pager} />
          </>
        )}
      </section>

      <AdminFormModal
        open={open}
        eyebrow={editingId ? "SỬA ẢNH" : "THÊM ẢNH"}
        title={editingId ? "Cập nhật hình ảnh" : "Thêm hình ảnh mới"}
        onClose={() => !saving && setOpen(false)}
      >
        <form className="admin-room-form admin-menu-form" onSubmit={submit}>
          <div className="admin-menu-image-upload-field">
            <span className="admin-menu-image-upload-label">Ảnh *</span>
            <input
              ref={imageInputRef}
              className="admin-menu-hidden-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={processingImage || saving}
              onChange={(event) => void handleImageChange(event)}
              aria-label="Chọn ảnh từ máy tính"
            />
            <button
              className="admin-primary-button admin-menu-upload-button"
              type="button"
              disabled={processingImage || saving}
              onClick={() => imageInputRef.current?.click()}
            >
              {processingImage ? "Đang xử lý ảnh..." : form.imageBase64 ? "Đổi ảnh" : "＋ Chọn ảnh"}
            </button>
            <small>Chọn ảnh JPG, PNG hoặc WEBP, tối đa 8 MB.</small>
          </div>

          {form.imageBase64 && <img className="admin-menu-preview" src={form.imageBase64} alt="Xem trước ảnh" />}

          <label>
            <span>Chú thích</span>
            <input
              maxLength={255}
              value={form.caption}
              onChange={(event) => setForm((current) => ({ ...current, caption: event.target.value }))}
              placeholder="Ví dụ: Sân vườn buổi tối"
            />
          </label>

          <label>
            <span>Thứ tự hiển thị</span>
            <input
              type="number"
              min={0}
              step={1}
              value={form.displayOrder}
              onChange={(event) => setForm((current) => ({ ...current, displayOrder: Number(event.target.value) }))}
            />
          </label>

          <label className="admin-gallery-active-check">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}
            />
            <span>Hiển thị trên trang chủ</span>
          </label>

          {formError && <div className="admin-room-form-notice error">⚠ {adminMessage(formError)}</div>}

          <div className="admin-room-modal-actions">
            <button className="admin-secondary-button" type="button" onClick={() => setOpen(false)} disabled={saving}>
              Hủy
            </button>
            <button className="admin-primary-button" type="submit" disabled={saving || processingImage}>
              {saving ? "Đang lưu..." : "Lưu ảnh"}
            </button>
          </div>
        </form>
      </AdminFormModal>
    </AdminRoomLayout>
  )
}

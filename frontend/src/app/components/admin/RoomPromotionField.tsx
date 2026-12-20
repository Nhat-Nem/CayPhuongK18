import { useEffect, useState } from "react"
import {
  getPromotions,
  promotionDiscountLabel,
  promotionStatus,
  type PromotionRecord,
} from "@/app/services/promotionStore"

type RoomPromotionFieldProps = {
  promotion: PromotionRecord | null
  onChange: (promotion: PromotionRecord | null) => void
  /** Backend đã lưu được ưu đãi cho lượt lưu trú hay chưa. */
  supported: boolean
  disabled: boolean
}

/** Ô chọn ưu đãi Khách sạn khi trả phòng, dùng chung cho khách đặt trước và khách vãng lai. */
export default function RoomPromotionField({ promotion, onChange, supported, disabled }: RoomPromotionFieldProps) {
  const [promotions, setPromotions] = useState<PromotionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getPromotions()
      .then((rows) => setPromotions(rows.filter((item) => item.applyType === 1 && promotionStatus(item) === "active")))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <label className="admin-s2-full">
        <span>Ưu đãi</span>
        <select
          value={promotion?.id ?? ""}
          onChange={(event) => onChange(promotions.find((item) => item.id === event.target.value) ?? null)}
          disabled={disabled || loading}
        >
          <option value="">
            {loading
              ? "Đang tải ưu đãi..."
              : promotions.length || failed
                ? "Không áp dụng ưu đãi"
                : "Không có ưu đãi khách sạn đang áp dụng"}
          </option>
          {promotions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} ({promotionDiscountLabel(item.discountType, item.discountPercent)})
            </option>
          ))}
        </select>
        {failed && <small>Không thể tải danh sách ưu đãi. Bạn vẫn có thể trả phòng không kèm ưu đãi.</small>}
      </label>
      {promotion && !supported && (
        <div className="admin-room-booking-modal-error admin-s2-full" role="alert">
          Hệ thống chưa lưu được ưu đãi cho tiền phòng, số tiền bên dưới chỉ để xem trước. Chọn “Không áp dụng ưu đãi” để trả phòng.
        </div>
      )}
    </>
  )
}

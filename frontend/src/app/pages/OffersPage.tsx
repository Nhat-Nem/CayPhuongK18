import { useEffect, useMemo, useState } from "react"
import Shell from "@/app/components/layout/Shell"
import Hero from "@/app/components/common/Hero"
import {
  formatPromotionDate,
  getCustomerPromotions,
  promotionApplyTypeLabel,
  promotionDaysLeft,
  type PromotionRecord,
} from "@/app/services/promotionStore"

function remainingLabel(daysLeft: number | null) {
  if (daysLeft === null) return "Sắp diễn ra"
  if (daysLeft === 0) return "Kết thúc hôm nay"
  return daysLeft <= 3 ? `Sắp hết hạn · còn ${daysLeft} ngày` : `Còn ${daysLeft} ngày`
}

export default function OffersPage() {
  const [category, setCategory] = useState("Tất cả")
  const [promotions, setPromotions] = useState<PromotionRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getCustomerPromotions()
      .then(setPromotions)
      .catch(() => setPromotions([]))
      .finally(() => setLoading(false))
  }, [])

  const filteredOffers = useMemo(
    () =>
      promotions.filter((promotion) => {
        if (category === "Tất cả") return true
        if (category === "Khách sạn") return promotion.applyType === 1
        return promotion.applyType === 2
      }),
    [category, promotions],
  )

  return (
    <Shell>
      <Hero
        image="dd726.png"
        title="ƯU ĐÃI"
        subtitle="Khám phá các chương trình giảm giá dành cho dịch vụ lưu trú và nhà hàng tại Cây Phượng K18."
      />
      <section className="section sage offers-section">
        <div className="offers-heading">
          <div>
            <p className="eyebrow">CHƯƠNG TRÌNH ƯU ĐÃI</p>
            <h2>
              Thêm trải nghiệm,
              <br />
              thêm nhiều niềm vui
            </h2>
          </div>
          <p>
            Theo dõi mức giảm, thời gian áp dụng và dịch vụ được hưởng ưu đãi để
            lựa chọn chương trình phù hợp với chuyến đi của bạn.
          </p>
        </div>

        <div className="offer-filters" aria-label="Lọc ưu đãi">
          {["Tất cả", "Khách sạn", "Nhà hàng"].map((item) => (
            <button
              className={category === item ? "active" : ""}
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="offers-empty">
            <strong>Đang tải chương trình ưu đãi...</strong>
          </div>
        ) : filteredOffers.length > 0 ? (
          <div className="offers-showcase">
            {filteredOffers.map((offer, index) => {
              const daysLeft = promotionDaysLeft(offer)
              const hasFeatured = category === "Tất cả"
              const featured = hasFeatured && index === 0
              // Thẻ lẻ cuối lưới 2 cột: trải hết bề ngang thay vì để trống nửa hàng.
              const gridCount = filteredOffers.length - (hasFeatured ? 1 : 0)
              const wide = !featured && index === filteredOffers.length - 1 && gridCount % 2 === 1
              return (
              <article
                className={`offer-card${featured ? " offer-featured" : ""}${wide ? " offer-wide" : ""}`}
                key={offer.id}
              >
                <div className="offer-card-image">
                  {offer.image ? (
                    <img src={offer.image} alt={offer.name} />
                  ) : (
                    <div className="offer-image-placeholder" aria-hidden="true" />
                  )}
                  <span>{promotionApplyTypeLabel(offer.applyType)}</span>
                  <strong className="offer-discount-badge">-{offer.discountPercent}%</strong>
                </div>
                <div className="offer-card-content">
                  <p className="offer-date">
                    {formatPromotionDate(offer.startDate)} – {formatPromotionDate(offer.endDate)}
                  </p>
                  <h3>{offer.name}</h3>
                  <p className={`offer-remaining${daysLeft !== null && daysLeft <= 3 ? " is-ending" : ""}`}>
                    {remainingLabel(daysLeft)}
                  </p>
                  <a
                    className="offer-book-link"
                    href={offer.applyType === 1 ? "/lien-he?type=room#yeu-cau-truc-tuyen" : "/lien-he?type=table#yeu-cau-truc-tuyen"}
                  >
                    {offer.applyType === 1 ? "Đặt phòng" : "Đặt bàn"} <span>→</span>
                  </a>
                  <a href={`/uu-dai/chi-tiet?id=${encodeURIComponent(offer.id)}`}>
                    Xem chi tiết ưu đãi <span>→</span>
                  </a>
                </div>
              </article>
              )
            })}
          </div>
        ) : (
          <div className="offers-empty">
            <strong>Chưa có chương trình phù hợp</strong>
            <span>Vui lòng quay lại sau để xem các ưu đãi mới.</span>
          </div>
        )}
      </section>
    </Shell>
  )
}

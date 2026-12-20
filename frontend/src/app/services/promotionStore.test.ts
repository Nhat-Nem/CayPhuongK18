import { describe, expect, it } from "vitest"
import { promotionDaysLeft, promotionDiscount, type PromotionRecord } from "./promotionStore"

const offer = (startDate: string, endDate: string) =>
  ({ startDate, endDate }) as PromotionRecord

describe("promotionDaysLeft", () => {
  const now = new Date("2026-12-13T15:30:00")

  it("counts calendar days to the end date", () => {
    expect(promotionDaysLeft(offer("2026-12-01", "2026-12-31"), now)).toBe(18)
  })

  it("returns 0 on the last day", () => {
    expect(promotionDaysLeft(offer("2026-12-01", "2026-12-13"), now)).toBe(0)
  })

  it("returns null before the offer starts", () => {
    expect(promotionDaysLeft(offer("2026-12-20", "2026-12-31"), now)).toBeNull()
  })
})

describe("promotionDiscount", () => {
  const offer = (discountType: "PERCENTAGE" | "FIXED_AMOUNT", discountPercent: number) =>
    ({ discountType, discountPercent }) as PromotionRecord

  it("takes a percentage or a fixed amount off", () => {
    expect(promotionDiscount(offer("PERCENTAGE", 15), 1_200_000)).toBe(180_000)
    expect(promotionDiscount(offer("FIXED_AMOUNT", 200_000), 1_200_000)).toBe(200_000)
  })

  it("never exceeds the amount, and is 0 without an offer", () => {
    expect(promotionDiscount(offer("FIXED_AMOUNT", 2_000_000), 1_200_000)).toBe(1_200_000)
    expect(promotionDiscount(null, 1_200_000)).toBe(0)
  })
})

import { describe, expect, it } from "vitest"
import { promotionDaysLeft, type PromotionRecord } from "./promotionStore"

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

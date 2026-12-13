import { describe, expect, it } from "vitest"
import { noteWithBookingDetails, splitBookingDetails } from "./contactFormsApi"

describe("booking details carried in the note", () => {
  const details = { arrivalAt: "2026-12-13T19:00:00+07:00", guestCount: 4, customerType: "BOOKED" as const }

  it("round-trips the customer note and the details", () => {
    const note = noteWithBookingDetails("Bàn gần cửa sổ", details)
    expect(splitBookingDetails(note)).toEqual({ note: "Bàn gần cửa sổ", details })
  })

  it("works without a customer note", () => {
    expect(splitBookingDetails(noteWithBookingDetails(undefined, details))).toEqual({ note: null, details })
  })

  it("leaves old notes untouched", () => {
    expect(splitBookingDetails("122")).toEqual({ note: "122", details: {} })
    expect(splitBookingDetails(null)).toEqual({ note: null, details: {} })
  })
})

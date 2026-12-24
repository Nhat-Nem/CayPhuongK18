import { describe, expect, it } from "vitest"
import { findOverlappingBookings, type RoomBookingRequestRecord } from "./roomBookingRequestApi"
import { busyTablesOn, type TableBookingRequestRecord } from "./tableBookingRequestApi"
import { normalizePhone } from "./walkInApi"
import { vietnamDate } from "@/app/utils/vietnamDate"

const table = (tableNumber: string, status: string, arrivalAt: string) =>
  ({ tableNumber, status, arrivalAt, createdAt: "2026-12-01T03:00:00Z" }) as TableBookingRequestRecord

const room = (id: string, status: string, checkIn: string, checkOut: string, roomType = "Phòng đôi 101") =>
  ({ id, status, checkIn, checkOut, roomType }) as RoomBookingRequestRecord

it("vietnamDate keeps the Vietnamese day before 7 a.m.", () => {
  expect(vietnamDate("2026-12-24T06:30:00+07:00")).toBe("2026-12-24")
  expect(vietnamDate("2026-12-24T23:30:00+07:00")).toBe("2026-12-24")
})

it("normalizePhone gives the 10 digits the backend accepts", () => {
  expect(normalizePhone("0912 345 678")).toBe("0912345678")
  expect(normalizePhone("+84 912.345.678")).toBe("0912345678")
})

it("busyTablesOn only holds tables on the day of the visit", () => {
  const requests = [
    table("B01", "CONFIRMED", "2026-12-30T19:00:00+07:00"),
    table("B02", "SERVING", "2026-12-24T11:00:00+07:00"),
    table("B03", "COMPLETED", "2026-12-24T11:00:00+07:00"),
  ]
  expect([...busyTablesOn(requests, "2026-12-24", "2026-12-24")]).toEqual(["B02"])
  expect([...busyTablesOn(requests, "2026-12-30", "2026-12-24")]).toEqual(["B01"])
})

describe("findOverlappingBookings", () => {
  const record = room("1", "PENDING", "2027-01-01", "2027-01-03")

  it("finds confirmed or staying guests sharing a night", () => {
    const others = [room("2", "CONFIRMED", "2027-01-02", "2027-01-04"), room("3", "SERVING", "2026-12-30", "2027-01-02")]
    expect(findOverlappingBookings(record, [record, ...others])).toEqual(others)
  })

  it("ignores back-to-back stays, other rooms and unconfirmed requests", () => {
    expect(findOverlappingBookings(record, [
      room("2", "CONFIRMED", "2027-01-03", "2027-01-05"),
      room("3", "CONFIRMED", "2027-01-01", "2027-01-03", "Phòng đôi 102"),
      room("4", "PENDING", "2027-01-01", "2027-01-03"),
    ])).toEqual([])
  })
})

import { describe, expect, it } from "vitest"
import { requestMessage } from "./requestMessage"

describe("customer request error filtering", () => {
  it("does not expose malformed server response details", () => {
    expect(requestMessage(new SyntaxError("Unexpected token '<', <!DOCTYPE html>"), "unavailable")).toBe("unavailable")
  })
  it("preserves an actionable validation error", () => {
    expect(requestMessage(new Error("Vui lòng chọn hạng phòng."), "unavailable")).toBe("Vui lòng chọn hạng phòng.")
  })
  it("does not expose arbitrary error payloads", () => {
    expect(requestMessage(new Error("SQL connection failed"), "unavailable")).toBe("unavailable")
  })
})
import { describe, expect, it } from "vitest"
import { adminMessage } from "./adminMessage"

describe("admin presentation errors", () => {
  it("hides transport errors", () => {
    expect(adminMessage("Failed to fetch", "Không tải được thực đơn.")).toBe("Không tải được thực đơn.")
    expect(adminMessage('Unexpected token <, <!DOCTYPE html>')).toBe("Không thể hoàn tất yêu cầu. Vui lòng thử lại.")
  })
  it("preserves Vietnamese validation", () => {
    expect(adminMessage("Giá món phải là số lớn hơn hoặc bằng 0.")).toBe("Giá món phải là số lớn hơn hoặc bằng 0.")
    expect(adminMessage("Danh mục “Món chính” đang được món ăn sử dụng nên không thể xóa.")).toBe("Danh mục “Món chính” đang được món ăn sử dụng nên không thể xóa.")
  })
})
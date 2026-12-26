/** Ngày theo giờ Việt Nam, dạng YYYY-MM-DD (toISOString trả ngày theo UTC nên trước 7 giờ sáng bị lùi một ngày). */
export function vietnamDate(value: string | Date = new Date()) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(date)
}

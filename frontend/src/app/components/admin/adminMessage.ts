/** Presentation only: keep Vietnamese validation, hide transport details. */
export function adminMessage(message: string, fallback = "Không thể hoàn tất yêu cầu. Vui lòng thử lại."): string {
  const text = message.trim()
  if (!text || /unexpected token|<!doctype|<html|failed to fetch|network|fetch failed|SQL|ECONN|https?:\/\/|\b(?:404|405|500|502|503)\b|cannot\s+(?:get|post|patch|put|delete)/i.test(text)) return fallback
  if (/[À-ỹĐđ]/u.test(text)) return text
  return fallback
}
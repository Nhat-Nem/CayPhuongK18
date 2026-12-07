// @ts-nocheck -- imported legacy code written for looser compiler settings
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { createPortal } from "react-dom"
import { DayPicker } from "react-day-picker"
import { vi } from "react-day-picker/locale"
import "react-day-picker/style.css"

type DateFieldProps = {
  /** Giá trị dạng YYYY-MM-DD như input type="date"; bỏ trống thì ô tự giữ giá trị (dùng với name + FormData). */
  value?: string
  onChange?: (value: string) => void
  name?: string
  min?: string
  max?: string
  required?: boolean
  disabled?: boolean
  placeholder?: string
  "aria-label"?: string
}

function parseDate(value: string | undefined) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "")
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : undefined
}

function toValue(date: Date) {
  const pad = (part: number) => String(part).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function toDisplay(date: Date | undefined) {
  return date ? new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date) : ""
}

/** Ô chọn ngày dùng chung thay cho lịch mặc định của trình duyệt. */
export default function DateField({
  value,
  onChange,
  name,
  min,
  max,
  required,
  disabled,
  placeholder = "dd/mm/yyyy",
  "aria-label": ariaLabel,
}: DateFieldProps) {
  const [innerValue, setInnerValue] = useState("")
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<CSSProperties>({})
  const rootRef = useRef<HTMLSpanElement>(null)
  const popoverRef = useRef<HTMLSpanElement>(null)

  const current = value ?? innerValue
  const selected = parseDate(current)
  const minDate = parseDate(min)
  const maxDate = parseDate(max)
  const today = new Date()
  const todayAllowed = (!minDate || today >= minDate) && (!maxDate || toValue(today) <= toValue(maxDate))

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false)
    }
    // Lịch gắn vào body nên phải đóng khi cuộn trang (trừ khi cuộn trong chính lịch).
    const closeOnScroll = (event: Event) => {
      if (!popoverRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const close = () => setOpen(false)
    document.addEventListener("mousedown", closeOutside)
    window.addEventListener("scroll", closeOnScroll, true)
    window.addEventListener("resize", close)
    return () => {
      document.removeEventListener("mousedown", closeOutside)
      window.removeEventListener("scroll", closeOnScroll, true)
      window.removeEventListener("resize", close)
    }
  }, [open])

  // Lịch nổi trên cùng trang (gắn vào body) để khung form hay modal có overflow không che mất.
  const openPicker = () => {
    if (disabled || !rootRef.current) return
    const rect = rootRef.current.getBoundingClientRect()
    const popoverHeight = 390
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - 320))
    setPosition(
      window.innerHeight - rect.bottom < popoverHeight && rect.top > popoverHeight
        ? { left, bottom: window.innerHeight - rect.top + 6 }
        : { left, top: rect.bottom + 6 },
    )
    setOpen(true)
  }

  const commit = (next: string) => {
    if (value === undefined) setInnerValue(next)
    onChange?.(next)
    setOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Tab") return
    if (event.key === "Escape") {
      setOpen(false)
      return
    }
    event.preventDefault()
    if ((event.key === "Backspace" || event.key === "Delete") && !required) commit("")
    else if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") openPicker()
  }

  return (
    <span className="date-field" ref={rootRef}>
      {/* Ô hiển thị vẫn là input để giữ kiểu dáng của từng form và kiểm tra "required" của trình duyệt. */}
      <input
        value={toDisplay(selected)}
        onChange={() => undefined}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        inputMode="none"
        autoComplete="off"
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
      />
      {name && <input type="hidden" name={name} value={current} />}
      {open && createPortal(
        <span
          ref={popoverRef}
          className={`date-field-popover${rootRef.current?.closest(".form-field") ? " is-public" : ""}`}
          style={position}
          role="dialog"
          aria-label={ariaLabel ?? "Chọn ngày"}
        >
          <DayPicker
            mode="single"
            locale={vi}
            captionLayout="dropdown"
            formatters={{
              formatMonthDropdown: (month) => `Tháng ${month.getMonth() + 1}`,
              formatWeekdayName: (weekday) => ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][weekday.getDay()],
            }}
            selected={selected}
            defaultMonth={selected ?? minDate ?? maxDate}
            startMonth={minDate ?? new Date(today.getFullYear() - 100, 0)}
            endMonth={maxDate ?? new Date(today.getFullYear() + 5, 11)}
            disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
            onSelect={(date) => date && commit(toValue(date))}
          />
          {((!required && current) || todayAllowed) && (
            <span className="date-field-footer">
              {!required && current && (
                <button type="button" onClick={() => commit("")}>Xóa</button>
              )}
              {todayAllowed && (
                <button type="button" onClick={() => commit(toValue(today))}>Hôm nay</button>
              )}
            </span>
          )}
        </span>,
        document.body,
      )}
    </span>
  )
}

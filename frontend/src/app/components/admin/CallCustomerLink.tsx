import { useEffect, useState, type ReactNode } from "react"

type CallCustomerLinkProps = {
  phone: string
  className?: string
  children: ReactNode
}

/**
 * Link gọi khách. `tel:` chỉ mở trình gọi trên điện thoại hoặc máy có ứng dụng gọi,
 * nên khi bấm cũng chép số vào bộ nhớ tạm để nhân viên dùng trên máy tính.
 */
export default function CallCustomerLink({ phone, className, children }: CallCustomerLinkProps) {
  // Sau khi bấm luôn hiện số (kể cả khi trình duyệt chặn quyền chép), vài giây sau trở lại như cũ.
  const [feedback, setFeedback] = useState<"" | "shown" | "copied">("")

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(""), 4000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const copyPhone = () => {
    setFeedback("shown")
    void navigator.clipboard?.writeText(phone).then(() => setFeedback("copied"), () => undefined)
  }

  return (
    <a className={className} href={`tel:${phone.replace(/[^0-9+]/g, "")}`} onClick={copyPhone} title={`Gọi ${phone}`}>
      <span aria-live="polite">
        {feedback === "copied" ? `Đã chép số ${phone}` : feedback === "shown" ? `Số khách: ${phone}` : children}
      </span>
    </a>
  )
}

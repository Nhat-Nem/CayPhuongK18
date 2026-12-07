import type { ReactNode } from "react"
import Header from "@/app/components/layout/Header"
import SocialRail from "@/app/components/layout/SocialRail"
import QuickPhone from "@/app/components/layout/QuickPhone"
import Footer from "@/app/components/layout/Footer"

export default function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <SocialRail />
      <QuickPhone />
      <main className="rustic-site">{children}</main>
      <Footer />
    </>
  )
}


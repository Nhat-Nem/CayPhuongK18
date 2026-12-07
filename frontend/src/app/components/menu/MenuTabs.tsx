import { useCallback, useEffect, useMemo, useState } from "react"
import DishCard from "@/app/components/menu/DishCard"
import {
  getMenuCategories,
  getMenuDishes,
  MENU_UPDATED_EVENT,
  type MenuCategory,
  type MenuDish,
} from "@/app/services/menuStore"

export default function MenuTabs() {
  const [tab, setTab] = useState("all")
  const [query, setQuery] = useState("")
  const [allDishes, setAllDishes] = useState<MenuDish[]>([])
  const [categories, setCategories] = useState<MenuCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showAllMobileCategories, setShowAllMobileCategories] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")

    try {
      const [dishes, categoryRows] = await Promise.all([
        getMenuDishes(),
        getMenuCategories(),
      ])
      const categoriesById = new Map(
        categoryRows.map((category) => [category.id, category] as const),
      )
      setAllDishes(
        dishes.map((dish) => {
          const category = categoriesById.get(dish.categoryId)
          if (!category) return dish

          return {
            ...dish,
            category: category.name,
            group: category.name.toLocaleLowerCase("vi").includes("tráng miệng")
              ? ("Tráng miệng" as const)
              : ("Món ăn" as const),
          }
        }),
      )
      setCategories(categoryRows)

      setTab((currentTab) =>
        currentTab !== "all" && !categoryRows.some((category) => category.id === currentTab)
          ? "all"
          : currentTab,
      )
    } catch {
      setError("Thực đơn tạm thời chưa tải được. Vui lòng thử lại sau hoặc liên hệ để được tư vấn món ăn.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const handleUpdate = () => void refresh()
    window.addEventListener(MENU_UPDATED_EVENT, handleUpdate)
    return () => window.removeEventListener(MENU_UPDATED_EVENT, handleUpdate)
  }, [refresh])

  const visibleDishes = useMemo(() => {
    // Bỏ dấu để khách gõ "ga" vẫn ra "Gà".
    const fold = (value: string) =>
      value.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase()
    const keyword = fold(query.trim())

    return allDishes.filter(
      (dish) =>
        (tab === "all" || dish.categoryId === tab) &&
        (!keyword || fold(`${dish.name} ${dish.ingredient}`).includes(keyword)),
    )
  }, [allDishes, tab, query])

  const tabs = [
    { id: "all", name: "Tất cả" },
    ...categories.map((category) => ({ id: category.id, name: category.name })),
  ]

  return (
    <div className="menu-catalog">
      <aside className="menu-catalog-nav">
        <p className="eyebrow">DANH MỤC THỰC ĐƠN</p>
        <h3>Hôm nay bạn muốn thưởng thức gì?</h3>

        <label className="menu-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm món, nguyên liệu..."
            aria-label="Tìm món ăn"
          />
        </label>

        <div
          className={`tabs menu-tabs${showAllMobileCategories ? " is-expanded" : ""}`}
          aria-label="Danh mục món ăn"
        >
          {tabs.map((category, index) => {
            const count =
              category.id === "all"
                ? allDishes.length
                : allDishes.filter((dish) => dish.categoryId === category.id).length

            return (
              <button
                className={`${tab === category.id ? "active" : ""}${index >= 3 && tab !== category.id ? " menu-tab-extra" : ""}`}
                onClick={() => setTab(category.id)}
                aria-pressed={tab === category.id}
                key={category.id}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{category.name}</strong>
                <small>{count} món</small>
              </button>
            )
          })}
          {tabs.length > 3 && (
            <button
              className="menu-tabs-more"
              type="button"
              aria-expanded={showAllMobileCategories}
              onClick={() => setShowAllMobileCategories((current) => !current)}
            >
              {showAllMobileCategories
                ? "Thu gọn danh mục"
                : `Xem thêm ${tabs.length - 3} danh mục`}
            </button>
          )}
        </div>

        <div className="menu-reservation-note">
          <span className="script">Bữa ngon</span>
          <p>Đặt bàn trước để chúng tôi chuẩn bị không gian và món ăn chu đáo nhất.</p>
          <a href="/lien-he?type=table#yeu-cau-truc-tuyen">Đặt bàn ngay <span>→</span></a>
        </div>
      </aside>

      <div className="menu-catalog-main">
        {error && <div className="career-data-notice error">{error}</div>}

        {loading ? (
          <div className="career-data-notice">Đang tải thực đơn...</div>
        ) : error ? null : (
          <>
            <div className="menu-catalog-summary">
              <div>
                <span>{String(visibleDishes.length).padStart(2, "0")}</span>
                <p>lựa chọn trong danh mục</p>
              </div>
              <p>Mỗi món được chế biến khi khách gọi để giữ trọn độ tươi ngon và hương vị.</p>
            </div>

            <div className="dish-grid">
              {visibleDishes.map((dish, index) => (
                <DishCard dish={dish} featured={tab === "all" && index === 0} key={dish.id} />
              ))}
            </div>

            {visibleDishes.length === 0 && (
              <div className="career-data-notice">
                {query.trim() ? "Không tìm thấy món phù hợp." : "Danh mục này hiện chưa có món ăn."}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

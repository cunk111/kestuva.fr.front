import { ShopTheme } from "@/features/shop/shop-theme"

export default function ShopLayout({ children }: LayoutProps<"/shop">) {
	return <ShopTheme>{children}</ShopTheme>
}

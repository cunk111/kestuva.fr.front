import { useTranslations } from "next-intl"
import { WayBack } from "@/features/shop/way-back"

// Around the page of a Product, and around the one that says that it does not exist.
export default function ProductLayout({
	children,
}: LayoutProps<"/shop/[productId]">) {
	const t = useTranslations("Shop")
	return (
		<>
			<nav className="mx-auto mb-8 flex max-w-290 flex-wrap justify-between gap-3 sm:mb-10">
				<WayBack href="/shop">{t("title")}</WayBack>
				<WayBack href="/">{t("island")}</WayBack>
			</nav>
			{children}
		</>
	)
}

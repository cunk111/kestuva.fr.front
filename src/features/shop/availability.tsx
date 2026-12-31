import { useTranslations } from "next-intl"
import type { ProductSummary } from "./product-summary"

export function Availability({
	availability,
}: Pick<ProductSummary, "availability">) {
	const t = useTranslations("Shop")
	switch (availability.kind) {
		case "in-stock":
			return <p className="font-bold">{t("inStock")}</p>
		case "low-stock":
			return (
				<p className="font-bold">{t("left", { left: availability.left })}</p>
			)
		case "sold-out":
			return <p className="font-bold text-glass-error">{t("soldOut")}</p>
	}
}

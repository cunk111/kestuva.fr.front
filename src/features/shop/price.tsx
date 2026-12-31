import { useFormatter, useTranslations } from "next-intl"
import type { ProductSummary } from "./product-summary"

type PriceProps = Pick<ProductSummary, "price"> & {
	// Larger on the page of the Product.
	isLarge?: boolean
}

export function Price({ price, isLarge = false }: PriceProps) {
	const t = useTranslations("Shop")
	const format = useFormatter()
	const euros = format.number(price.euroCents / 100, {
		style: "currency",
		currency: "EUR",
		trailingZeroDisplay: "stripIfInteger",
	})
	return (
		<p
			className={`flex flex-wrap items-baseline gap-x-2.5 ${isLarge ? "" : "justify-center"}`}
		>
			<span className={`font-bold ${isLarge ? "text-3xl" : "text-lg"}`}>
				{euros}
			</span>{" "}
			<span
				className={`text-glass-line ${isLarge ? "text-lg" : "text-[0.9375rem]"}`}
			>
				{t("doubloons", { amount: price.doubloons })}
			</span>
		</p>
	)
}

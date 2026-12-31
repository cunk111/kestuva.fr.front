import { useFormatter, useTranslations } from "next-intl"
import { titleFont } from "@/features/sign-in/title-font"
import { Crate } from "./crate"
import { ProductPorthole } from "./product-porthole"
import type { ProductSummary } from "./product-summary"

type CatalogueProps = { products: readonly ProductSummary[] }

export function Catalogue({ products }: CatalogueProps) {
	const t = useTranslations("Shop")
	if (products.length === 0) {
		return <p className="mx-auto max-w-290">{t("empty")}</p>
	}
	return (
		<ul className="mx-auto grid max-w-290 grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 md:gap-x-8 md:gap-y-12 lg:grid-cols-4">
			{products.map((product) => (
				<li
					key={product.id}
					className="flex min-w-0 flex-col items-center gap-1.5 text-center"
				>
					<div className="mb-2.5 w-full md:w-[88%]">
						<ProductPorthole availability={product.availability}>
							<Crate />
						</ProductPorthole>
					</div>
					<h2
						className={`${titleFont.className} wrap-break-word max-w-full text-lg leading-tight md:text-[1.4375rem]`}
					>
						{product.name}
					</h2>
					<Price price={product.price} />
					<Availability availability={product.availability} />
				</li>
			))}
		</ul>
	)
}

function Price({ price }: Pick<ProductSummary, "price">) {
	const t = useTranslations("Shop")
	const format = useFormatter()
	const euros = format.number(price.euroCents / 100, {
		style: "currency",
		currency: "EUR",
		trailingZeroDisplay: "stripIfInteger",
	})
	return (
		<p className="flex flex-wrap items-baseline justify-center gap-x-2.5">
			<span className="font-bold text-lg">{euros}</span>{" "}
			<span className="text-[0.9375rem] text-glass-line">
				{t("doubloons", { amount: price.doubloons })}
			</span>
		</p>
	)
}

// Says nothing of a Product that is simply in stock.
function Availability({ availability }: Pick<ProductSummary, "availability">) {
	const t = useTranslations("Shop")
	switch (availability.kind) {
		case "in-stock":
			return null
		case "low-stock":
			return (
				<p className="font-bold text-sm">
					{t("left", { left: availability.left })}
				</p>
			)
		case "sold-out":
			return (
				<p className="font-bold text-glass-error text-sm">{t("soldOut")}</p>
			)
	}
}

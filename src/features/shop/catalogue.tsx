import Link from "next/link"
import { useTranslations } from "next-intl"
import { titleFont } from "@/features/sign-in/title-font"
import { Availability } from "./availability"
import { Price } from "./price"
import { ProductPicture } from "./product-picture"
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
					className="group relative flex min-w-0 flex-col items-center gap-1.5 text-center"
				>
					<div className="mb-2.5 w-full md:w-[88%]">
						<ProductPorthole availability={product.availability}>
							<ProductPicture product={product} />
						</ProductPorthole>
					</div>
					<h2
						className={`${titleFont.className} wrap-break-word max-w-full text-lg leading-tight md:text-[1.4375rem]`}
					>
						{/* It covers the whole Product, but a screen reader only hears the name. */}
						<Link
							href={`/shop/${product.id}`}
							className="outline-none after:absolute after:-inset-1.5 after:rounded-3xl after:outline-glass-ink focus-visible:after:outline-3 focus-visible:after:outline-solid group-hover:underline"
						>
							{product.name}
						</Link>
					</h2>
					<Price price={product.price} />
					{/* Only what stands out: most Products are simply in stock. */}
					{product.availability.kind !== "in-stock" && (
						<div className="text-sm">
							<Availability availability={product.availability} />
						</div>
					)}
				</li>
			))}
		</ul>
	)
}

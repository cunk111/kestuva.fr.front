import { titleFont } from "@/features/sign-in/title-font"
import { Availability } from "./availability"
import { Crate } from "./crate"
import { Price } from "./price"
import type { Product } from "./product"
import { ProductPorthole } from "./product-porthole"

type ProductDetailsProps = { product: Product }

export function ProductDetails({ product }: ProductDetailsProps) {
	return (
		<article className="mx-auto grid max-w-290 items-center gap-x-20 gap-y-8 md:grid-cols-2">
			<div className="w-full max-w-140 justify-self-center">
				<ProductPorthole availability={product.availability}>
					<Crate />
				</ProductPorthole>
			</div>
			<div className="flex min-w-0 flex-col gap-5">
				<h1
					className={`${titleFont.className} wrap-break-word text-[2.25rem] leading-tight lg:text-[3.375rem]`}
				>
					{product.name}
				</h1>
				<p className="wrap-break-word max-w-lg text-lg lg:text-xl">
					{product.description}
				</p>
				<Price price={product.price} isLarge />
				<Availability availability={product.availability} />
			</div>
		</article>
	)
}

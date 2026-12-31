import { Crate } from "./crate"
import { findObjectId } from "./objects/object-ids"
import type { ProductSummary } from "./product-summary"

type ProductPictureProps = {
	product: Pick<ProductSummary, "id" | "pictureDescription">
	className?: string
}

// Taken from the object of the Product by scripts/capture-product-pictures.ts (plan 010, D19).
export function ProductPicture({
	product,
	className = "",
}: ProductPictureProps) {
	const id = findObjectId(product.id)
	return id === undefined ? (
		<Crate />
	) : (
		// biome-ignore lint/performance/noImgElement: the pictures are already sized and compressed.
		<img
			src={`/objects/${id}.webp`}
			alt={product.pictureDescription}
			// So that nothing moves when it arrives.
			className={`block aspect-square w-full ${className}`}
		/>
	)
}

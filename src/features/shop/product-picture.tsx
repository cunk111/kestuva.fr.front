import { Crate } from "./crate"
import type { ProductSummary } from "./product-summary"

type ProductPictureProps = {
	product: Pick<ProductSummary, "id" | "pictureDescription">
}

export function ProductPicture(_props: ProductPictureProps) {
	return <Crate />
}

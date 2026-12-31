"use client"

import type { ProductSummary } from "./product-summary"

type TurningProductProps = {
	product: Pick<ProductSummary, "id" | "pictureDescription" | "availability">
}

export function TurningProduct(_props: TurningProductProps) {
	return null
}

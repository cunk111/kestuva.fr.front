import type { BackClient } from "@/lib/back-client"
import type { Product } from "./product"

export type ProductAnswer =
	| { kind: "found"; product: Product }
	| { kind: "unknown" }
	| { kind: "no-answer" }

export async function readProduct(
	_client: BackClient,
	_productId: string,
): Promise<ProductAnswer> {
	return { kind: "no-answer" }
}

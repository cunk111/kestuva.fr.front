import { LANGUAGE } from "@/i18n/language"
import type { BackClient } from "@/lib/back-client"
import type { Product } from "./product"
import { PATIENCE_MS } from "./read-catalogue"

export type ProductAnswer =
	| { kind: "found"; product: Product }
	| { kind: "unknown" }
	| { kind: "no-answer" }

// The identifier comes from the address, so it can be anything. The back answers 400 to one that no Product
// could have, and 404 to one that no Product has: for the reader, both are the same.
const UNKNOWN: readonly number[] = [400, 404]

export async function readProduct(
	client: BackClient,
	productId: string,
): Promise<ProductAnswer> {
	try {
		const { data, response } = await client.GET("/products/{productId}", {
			params: { path: { productId }, query: { language: LANGUAGE } },
			signal: AbortSignal.timeout(PATIENCE_MS),
		})
		if (data !== undefined) {
			return { kind: "found", product: data.product }
		}
		if (UNKNOWN.includes(response.status)) {
			return { kind: "unknown" }
		}
		console.error(
			`The back answered ${response.status} to GET /products/{productId}.`,
		)
	} catch (error) {
		console.error(error)
	}
	return { kind: "no-answer" }
}

import { LANGUAGE } from "@/i18n/language"
import type { BackClient } from "@/lib/back-client"
import type { ProductSummary } from "./product-summary"

// After that, the page rather says that the Shop does not answer.
export const PATIENCE_MS = 5_000

// null when the back does not give them, whatever the reason: only the logs say which (AC2.4).
export async function readCatalogue(
	client: BackClient,
): Promise<readonly ProductSummary[] | null> {
	try {
		const { data, response } = await client.GET("/products", {
			params: { query: { language: LANGUAGE } },
			signal: AbortSignal.timeout(PATIENCE_MS),
		})
		if (data !== undefined) {
			return data.products
		}
		console.error(`The back answered ${response.status} to GET /products.`)
	} catch (error) {
		console.error(error)
	}
	return null
}

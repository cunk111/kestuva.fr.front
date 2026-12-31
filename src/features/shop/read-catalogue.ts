import type { BackClient } from "@/lib/back-client"
import type { ProductSummary } from "./product-summary"

export async function readCatalogue(
	_client: BackClient,
): Promise<readonly ProductSummary[] | null> {
	return []
}

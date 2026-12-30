import type { components } from "@cunk111/kestuva-contract"
import type { BackClient } from "@/lib/back-client"

export type User = components["schemas"]["User"]

// Nobody should wait longer than that for a page because the back is slow.
const PATIENCE_MS = 3_000

// null is a Visitor, and so is any failure: the site works without the back (plan 009, D6).
export async function askWhoIsThere(
	client: BackClient,
	headers: { cookie?: string } = {},
): Promise<User | null> {
	try {
		const { data } = await client.GET("/session", {
			headers,
			signal: AbortSignal.timeout(PATIENCE_MS),
		})
		return data?.user ?? null
	} catch {
		return null
	}
}

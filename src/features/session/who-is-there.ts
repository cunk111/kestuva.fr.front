import type { components } from "@cunk111/kestuva-contract"
import type { BackClient } from "@/lib/back-client"

export type User = components["schemas"]["User"]

export async function askWhoIsThere(
	_client: BackClient,
	_headers: { cookie?: string } = {},
): Promise<User | null> {
	return { name: "" }
}

import type { BackClient } from "@/lib/back-client"

// Longer than for the question of who is there: here, somebody has asked for something.
const PATIENCE_MS = 10_000

// Whether the User is signed out. Without a clear answer, they may not be (plan 009, D13).
export async function askToSignOut(client: BackClient): Promise<boolean> {
	try {
		const { response } = await client.DELETE("/session", {
			signal: AbortSignal.timeout(PATIENCE_MS),
		})
		return response.ok
	} catch {
		return false
	}
}

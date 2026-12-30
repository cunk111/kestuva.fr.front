import type { components } from "@cunk111/kestuva-contract"
import type { User } from "@/features/session/who-is-there"
import type { BackClient } from "@/lib/back-client"

export type Credentials = components["schemas"]["Credentials"]

export type Refusal =
	| { reason: "wrong-credentials" }
	| { reason: "too-many-attempts"; minutes: number }
	| { reason: "no-answer" }

type SignInAnswer = { ok: true; value: User } | { ok: false; error: Refusal }

// Longer than for the question of who is there: here, somebody has asked for something.
const PATIENCE_MS = 10_000

const refuse = (error: Refusal): SignInAnswer => ({ ok: false, error })

export async function askToSignIn(
	client: BackClient,
	credentials: Credentials,
): Promise<SignInAnswer> {
	try {
		const { data, error, response } = await client.POST("/session", {
			body: credentials,
			signal: AbortSignal.timeout(PATIENCE_MS),
		})
		if (data !== undefined) {
			return { ok: true, value: data.user }
		}
		switch (error.error) {
			// Too long for the contract: no User has them, so they are wrong like any other.
			case "invalid-request":
			case "wrong-credentials":
				return refuse({ reason: "wrong-credentials" })
			case "too-many-attempts":
				return refuse({
					reason: "too-many-attempts",
					minutes: Math.max(
						1,
						Math.ceil(Number(response.headers.get("retry-after")) / 60),
					),
				})
			default:
				return refuse({ reason: "no-answer" })
		}
	} catch {
		return refuse({ reason: "no-answer" })
	}
}

// null when the site cannot answer.
export async function askForDemoUser(
	client: BackClient,
): Promise<Credentials | null> {
	try {
		const { data } = await client.GET("/demo-user", {
			signal: AbortSignal.timeout(PATIENCE_MS),
		})
		return data ?? null
	} catch {
		return null
	}
}

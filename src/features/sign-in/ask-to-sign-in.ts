import type { components } from "@cunk111/kestuva-contract"
import type { User } from "@/features/session/who-is-there"
import type { BackClient } from "@/lib/back-client"

export type Credentials = components["schemas"]["Credentials"]

export type Refusal =
	| { reason: "wrong-credentials" }
	| { reason: "too-many-attempts"; minutes: number }
	| { reason: "no-answer" }

type SignInAnswer = { ok: true; value: User } | { ok: false; error: Refusal }

export async function askToSignIn(
	_client: BackClient,
	_credentials: Credentials,
): Promise<SignInAnswer> {
	return { ok: true, value: { name: "" } }
}

export async function askForDemoUser(
	_client: BackClient,
): Promise<Credentials | null> {
	return { email: "", password: "" }
}

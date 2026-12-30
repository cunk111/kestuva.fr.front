export function readBackUrl(env: Record<string, string | undefined>): string {
	return env.BACK_URL ?? ""
}

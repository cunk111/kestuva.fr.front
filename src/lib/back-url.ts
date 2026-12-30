// Throws rather than returning a Result: the site must not start without it (SEC2).
export function readBackUrl(env: Record<string, string | undefined>): string {
	const address = env.BACK_URL
	if (
		address === undefined ||
		!URL.canParse(address) ||
		!/^https?:$/.test(new URL(address).protocol)
	) {
		throw new Error(
			"BACK_URL must be the address of the back, such as http://127.0.0.1:4000. See .env.example.",
		)
	}
	return address
}

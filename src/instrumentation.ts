// Next.js calls it once, when the server starts.
export async function register() {
	// Imported here only: Next.js also builds this file for a runtime where a process cannot be stopped.
	if (process.env.NEXT_RUNTIME === "nodejs") {
		const { checkConfiguration } = await import("@/lib/check-configuration")
		checkConfiguration()
	}
}

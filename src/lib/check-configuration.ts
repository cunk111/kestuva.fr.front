import { readBackUrl } from "./back-url"

// Next.js logs an error thrown when the server starts, and goes on. So we stop the server ourselves (SEC2).
export function checkConfiguration(): void {
	try {
		readBackUrl(process.env)
	} catch (error) {
		console.error(error)
		process.exit(1)
	}
}

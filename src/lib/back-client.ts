import type { paths } from "@cunk111/kestuva-contract"
import createClient from "openapi-fetch"

export type BackClient = ReturnType<typeof createBackClient>

// The only way to call the back (A8): what the contract does not have does not compile.
export function createBackClient(baseUrl: string) {
	return createClient<paths>({ baseUrl })
}

// In the browser, which only knows the site: src/proxy.ts relays its calls to the back (A6).
export const createSiteClient = () =>
	createBackClient(`${window.location.origin}/api`)

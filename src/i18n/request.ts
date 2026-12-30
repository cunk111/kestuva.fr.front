import { getRequestConfig } from "next-intl/server"
import { LANGUAGE, MESSAGES } from "./language"

// Where next-intl finds the texts of what is rendered on the server.
// A default export, because next-intl imposes it (K5).
export default getRequestConfig(async () => ({
	locale: LANGUAGE,
	messages: MESSAGES,
}))

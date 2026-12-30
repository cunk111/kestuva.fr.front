import type { LANGUAGE, MESSAGES } from "@/i18n/language"

// Lets TypeScript refuse a text that does not exist, or one that lacks a value (ADR 0009).
declare module "next-intl" {
	interface AppConfig {
		Locale: typeof LANGUAGE
		Messages: typeof MESSAGES
	}
}

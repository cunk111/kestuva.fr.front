import type { useTranslations } from "next-intl"
import type { MESSAGES } from "./language"

// What useTranslations gives for one part of the texts, for the functions that are not components.
export type Translator<Part extends keyof typeof MESSAGES> = ReturnType<
	typeof useTranslations<Part>
>

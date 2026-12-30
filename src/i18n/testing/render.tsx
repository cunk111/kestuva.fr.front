import { render as renderAlone } from "@testing-library/react"
import { NextIntlClientProvider } from "next-intl"
import type { ReactNode } from "react"
import { LANGUAGE, MESSAGES } from "../language"

export function SiteTexts({ children }: { children: ReactNode }) {
	return (
		<NextIntlClientProvider locale={LANGUAGE} messages={MESSAGES}>
			{children}
		</NextIntlClientProvider>
	)
}

// The render of Testing Library, with the texts of the site, as the root layout gives them.
export const render = (page: ReactNode) =>
	renderAlone(page, { wrapper: SiteTexts })

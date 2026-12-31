"use client"

import type { ReactNode } from "react"
import { useTheme } from "@/features/theme/theme-provider"

// The colours of the pages of the Shop are those of the Theme (globals.css). It is only known in the
// browser, so the page stays hidden until then: showing Day first would flash at night (plan 010, D15).
export function ShopTheme({ children }: { children: ReactNode }) {
	const theme = useTheme().siteTheme?.theme
	return (
		<main
			data-theme={theme}
			style={theme === undefined ? { visibility: "hidden" } : undefined}
			className="min-h-dvh bg-glass-solid px-4 pt-7 pb-10 text-glass-ink sm:px-10 sm:pt-12 sm:pb-16"
		>
			{children}
		</main>
	)
}

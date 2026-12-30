"use client"

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react"
import { resolveSky, type Sky } from "./resolve-sky"
import { resolveTheme } from "./resolve-theme"
import type { Theme } from "./theme"

type SiteTheme = {
	theme: Theme
	sky: Sky
	// When the site opened, and where: the sky never follows the time afterwards (spec 002, AC1.5).
	opening: { now: Date; timeZone: string }
}

type ThemeChoice = {
	// Unknown until the page runs in the browser: the server does not know the Visitor's time zone.
	siteTheme: SiteTheme | undefined
	chooseTheme: (chosen: Theme) => void
}

const ThemeContext = createContext<ThemeChoice>({
	siteTheme: undefined,
	chooseTheme: () => {},
})

export const useTheme = () => useContext(ThemeContext)

// Above the pages, so that the choice made by hand goes from one to another. Never stored: it ends
// with a reload (plan 010, D14).
export function ThemeProvider({ children }: { children: ReactNode }) {
	const [siteTheme, setSiteTheme] = useState<SiteTheme>()

	// Once, on opening: the Theme does not follow the sun afterwards (spec 001, AC2.5).
	useEffect(() => {
		const { timeZone } = new Intl.DateTimeFormat().resolvedOptions()
		const now = new Date()
		const theme = resolveTheme(now, timeZone)
		setSiteTheme({
			theme,
			sky: resolveSky(now, timeZone, theme, false),
			opening: { now, timeZone },
		})
	}, [])

	const chooseTheme = useCallback((theme: Theme) => {
		setSiteTheme(
			(current) =>
				current && {
					...current,
					theme,
					sky: resolveSky(
						current.opening.now,
						current.opening.timeZone,
						theme,
						true,
					),
				},
		)
	}, [])

	const choice = useMemo(
		() => ({ siteTheme, chooseTheme }),
		[siteTheme, chooseTheme],
	)
	return <ThemeContext value={choice}>{children}</ThemeContext>
}

"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { Theme } from "./theme/theme"

const THEMES: readonly Theme[] = ["Day", "Dusk", "Night"]

type ThemeToggleProps = {
	theme: Theme
	onThemeChange: (theme: Theme) => void
}

export function ThemeToggle({ theme }: ThemeToggleProps) {
	return (
		<RadioGroup aria-label="Theme" value={theme}>
			{THEMES.map((option) => (
				<label key={option}>
					<RadioGroupItem value={option} />
					{option}
				</label>
			))}
		</RadioGroup>
	)
}

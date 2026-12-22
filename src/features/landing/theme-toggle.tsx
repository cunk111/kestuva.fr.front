"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { Theme } from "./theme/theme"

const THEMES: readonly Theme[] = ["Day", "Dusk", "Night"]

function isTheme(value: unknown): value is Theme {
	return THEMES.some((theme) => theme === value)
}

type ThemeToggleProps = {
	theme: Theme
	onThemeChange: (theme: Theme) => void
}

// Three radio buttons side by side (D12): any Theme is one click or one arrow key away. The
// active one has a filled dot and bold text, so it is not shown by colour alone (WCAG 1.4.1).
export function ThemeToggle({ theme, onThemeChange }: ThemeToggleProps) {
	return (
		<RadioGroup
			aria-label="Theme"
			value={theme}
			onValueChange={(value) => {
				if (isTheme(value)) {
					onThemeChange(value)
				}
			}}
			className="flex w-auto gap-1 rounded-xl bg-white p-1 shadow-md"
		>
			{THEMES.map((option) => (
				<label
					key={option}
					className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-slate-900 text-sm hover:bg-slate-100 has-data-checked:bg-slate-100 has-data-checked:font-semibold has-focus-visible:ring-2 has-focus-visible:ring-slate-900"
				>
					<RadioGroupItem
						value={option}
						// The generated border is too pale on white for the 3:1 that WCAG 1.4.11 asks. The focus
						// ring goes around the whole option instead: on the filled dot, it would not show.
						className="border-slate-500 focus-visible:ring-0"
					/>
					{option}
				</label>
			))}
		</RadioGroup>
	)
}

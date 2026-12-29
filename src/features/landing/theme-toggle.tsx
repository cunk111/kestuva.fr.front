"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { Theme } from "./theme/theme"
import { ThemePicture } from "./theme-picture"

const THEMES: readonly Theme[] = ["Day", "Dusk", "Night"]

function isTheme(value: unknown): value is Theme {
	return THEMES.some((theme) => theme === value)
}

type ThemeToggleProps = {
	theme: Theme
	onThemeChange: (theme: Theme) => void
}

// Three radio buttons side by side (plan 001, D12): any Theme is one click or one arrow key away. The
// active one has its name beside its picture, so it is not shown by colour alone (WCAG 1.4.1).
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
			className="glass-blur inset-ring-[1.5px] inset-ring-glass-edge flex w-auto gap-0 rounded-full bg-glass p-1 text-glass-ink shadow-lg"
		>
			{THEMES.map((option) => (
				<label
					key={option}
					className="group/theme relative flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-2.75 outline-offset-3 hover:bg-glass-solid has-data-checked:bg-glass-active has-data-checked:text-glass-active-ink has-focus-visible:z-1 has-focus-visible:outline-3 has-focus-visible:outline-glass-ink has-focus-visible:ring-3 has-focus-visible:ring-glass-solid"
				>
					<RadioGroupItem
						value={option}
						hasDot={false}
						// As large as the option, and not drawn: the option shows its state and its focus.
						className="absolute inset-0 aspect-auto size-full border-0 after:hidden focus-visible:ring-0 data-checked:bg-transparent"
					/>
					<ThemePicture theme={option} />
					{/* Always in the page, for screen readers. A column of 0fr takes no width, and one of 1fr the
					width of the name: unlike "auto", they can slide from one to the other. */}
					<span className="grid grid-cols-[0fr] ease-out group-has-data-checked/theme:grid-cols-[1fr] motion-safe:transition-[grid-template-columns] motion-safe:duration-250">
						<span className="min-w-0 overflow-hidden">
							<span className="block w-max pr-1 pl-1.75 font-semibold text-[0.9375rem]">
								{option}
							</span>
						</span>
					</span>
					{/* The name of another Theme, under the mouse. Its lower margin is a part of it, so that the
					mouse can go from the option to the name without closing it (WCAG 1.4.13). */}
					<span
						aria-hidden="true"
						className="invisible absolute bottom-full left-1/2 -translate-x-1/2 pb-2 group-hover/theme:visible group-has-data-checked/theme:hidden"
					>
						<span className="block rounded-full bg-glass-solid px-3 py-1 text-glass-ink text-sm">
							{option}
						</span>
					</span>
				</label>
			))}
		</RadioGroup>
	)
}

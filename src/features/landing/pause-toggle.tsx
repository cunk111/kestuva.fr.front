"use client"

import { useTranslations } from "next-intl"
import { Toggle } from "@/components/ui/toggle"

type PauseToggleProps = {
	isPaused: boolean
	onPausedChange: (isPaused: boolean) => void
}

// The name stays the same in both states: "pressed" is what tells that the scene is paused. The
// picture changes with it, so the state is not shown by colour alone (WCAG 1.4.1). The focus is
// a double ring, one light and one dark, so that one of them shows on any scene (plan 008, D12).
export function PauseToggle({ isPaused, onPausedChange }: PauseToggleProps) {
	const t = useTranslations("Landing")
	const picture = isPaused ? "M4 2l10 6-10 6z" : "M3 2h4v12H3zM9 2h4v12H9z"
	return (
		<Toggle
			aria-label={t("pause")}
			pressed={isPaused}
			onPressedChange={(pressed) => onPausedChange(pressed)}
			className="glass-blur inset-ring-[1.5px] inset-ring-glass-edge size-13 rounded-full bg-glass p-0 text-glass-ink shadow-lg outline-offset-3 hover:bg-glass-solid hover:text-glass-ink focus-visible:border-transparent focus-visible:ring-3 focus-visible:ring-glass-solid focus-visible:outline-3 focus-visible:outline-glass-ink focus-visible:outline-solid aria-pressed:bg-glass aria-pressed:hover:bg-glass-solid"
		>
			<svg
				viewBox="0 0 16 16"
				fill="currentColor"
				aria-hidden="true"
				className="overflow-visible"
			>
				<path d={picture} strokeWidth="5" className="glass-halo" />
				<path d={picture} />
			</svg>
		</Toggle>
	)
}

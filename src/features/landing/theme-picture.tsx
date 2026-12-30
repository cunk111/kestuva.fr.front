import type { Theme } from "@/features/theme/theme"

const LINES: Readonly<Record<Theme, readonly string[]>> = {
	Day: [
		"M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0",
		"M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4",
	],
	Dusk: [
		"M7.5 14.5a4.5 4.5 0 0 1 9 0",
		"M12 5v2.5M4.9 8.6l1.6 1.3M19.1 8.6l-1.6 1.3M3 14.5h18M6.5 18.5h11",
	],
	Night: ["M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"],
}

// A sun, a sun on the horizon, a moon, in the colour of the text around. The name of the Theme is
// always written next to it, so screen readers skip the picture.
export function ThemePicture({ theme }: { theme: Theme }) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			className="size-5.5 shrink-0 overflow-visible"
		>
			{/* The active Theme stands on its solid pill, where the halo would be a stain. */}
			<path
				d={LINES[theme].join("")}
				strokeWidth="6"
				className="glass-halo group-has-data-checked/theme:opacity-0 motion-safe:transition-opacity motion-safe:duration-600"
			/>
			<path d={LINES[theme].join("")} />
		</svg>
	)
}

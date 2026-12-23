import { SCENE_DESCRIPTIONS } from "./scene-description"
import type { Theme } from "./theme/theme"

// Taken from the Graphic Scene by scripts/capture-fallback-pictures.ts.
const FILES: Readonly<Record<Theme, string>> = {
	Day: "/fallback/day",
	Dusk: "/fallback/dusk",
	Night: "/fallback/night",
}

export function FallbackPicture({ theme }: { theme: Theme }) {
	const file = FILES[theme]
	return (
		<picture>
			{/* A wide picture cropped to a tall screen would cut the island on both sides. */}
			<source
				media="(max-aspect-ratio: 1/1)"
				srcSet={`${file}-portrait.webp`}
			/>
			<img
				src={`${file}.webp`}
				alt={SCENE_DESCRIPTIONS[theme]}
				className="absolute inset-0 size-full object-cover"
			/>
		</picture>
	)
}

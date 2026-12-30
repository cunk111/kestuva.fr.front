import { useTranslations } from "next-intl"
import type { Theme } from "@/features/theme/theme"
import { QuoteText } from "./quote/quote-text"
import { describeScene } from "./scene-description"
import { useTallScreen } from "./use-tall-screen"

// Taken from the Graphic Scene by scripts/capture-fallback-pictures.ts.
const FILES: Readonly<Record<Theme, string>> = {
	Day: "/fallback/day",
	Dusk: "/fallback/dusk",
	Night: "/fallback/night",
}

// In the Porthole of the sign-in: the tall picture, whose sky has no words. It shows as much of the island
// as the scene does there.
export function PortholePicture({ theme }: { theme: Theme }) {
	const t = useTranslations("Scene")
	return (
		// biome-ignore lint/performance/noImgElement: the Fallback pictures are already sized and compressed.
		<img
			src={`${FILES[theme]}-portrait.webp`}
			alt={describeScene(t, theme)}
			className="size-full object-[50%_67%] object-cover"
		/>
	)
}

// The wider the screen, the more the tall picture is enlarged: the words are then over a sea that is
// darker by Day than the sky and the far sea behind them in the Graphic Scene.
const MORE_HALO = 4

export function FallbackPicture({ theme }: { theme: Theme }) {
	const t = useTranslations("Scene")
	const file = FILES[theme]
	const isTallScreen = useTallScreen()
	return (
		<>
			<picture>
				{/* A wide picture cropped to a tall screen would cut the island on both sides. */}
				<source
					media="(max-aspect-ratio: 1/1)"
					srcSet={`${file}-portrait.webp`}
				/>
				<img
					src={`${file}.webp`}
					alt={describeScene(t, theme)}
					// A very wide screen crops the picture: more at the bottom than at the top, where the words
					// of the Quote are.
					className="absolute inset-0 size-full object-[50%_15%] object-cover [@media(max-aspect-ratio:1/1)]:object-center"
				/>
			</picture>
			{isTallScreen && (
				// The description of the picture gives the words: a screen reader reads them once.
				<div aria-hidden>
					<QuoteText theme={theme} moreHalo={MORE_HALO} />
				</div>
			)}
		</>
	)
}

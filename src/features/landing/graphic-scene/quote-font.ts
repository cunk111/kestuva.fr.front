import { useEffect, useState } from "react"
import type { Theme } from "../theme/theme"

export const QUOTE_FONT = "Quote"
// The thickness of the upright strokes of this font, as a share of its size.
export const QUOTE_STEM = 0.028
export const QUOTE_COLORS: Readonly<Record<Theme, string>> = {
	Day: "#17566f",
	Dusk: "#3b1d4a",
	Night: "#eef3ff",
}

export function useQuoteFont() {
	const [isReady, setIsReady] = useState(false)
	useEffect(() => {
		new FontFace(QUOTE_FONT, "url(/fonts/noto-serif-thin.woff2)", {
			weight: "100",
		})
			.load()
			.then((font) => {
				document.fonts.add(font)
				setIsReady(true)
			})
	}, [])
	return isReady
}

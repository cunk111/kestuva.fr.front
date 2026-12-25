import { useEffect, useState } from "react"

export const QUOTE_FONTS = [
	{ label: "Noto Serif Thin", file: "noto-serif-100" },
	{ label: "Noto Serif ExtraLight", file: "noto-serif-200" },
	{ label: "Roboto Serif Thin", file: "roboto-serif-100" },
	{ label: "Source Serif ExtraLight", file: "source-serif-4-200" },
	{ label: "Noto Serif Display Thin", file: "noto-serif-display-100" },
	{ label: "Fraunces Thin", file: "fraunces-100" },
	{ label: "Newsreader ExtraLight", file: "newsreader-200" },
] as const

// Under the two lines and aligned with their right end. Its strokes are a little thinner than theirs:
// at this size, the same thickness would look bold.
export const AUTHOR = {
	text: "— John Donne",
	shareOfWidth: 0.45,
	shareOfStem: 0.6,
}

const PIXELS_PER_EM = 1000

export type QuoteFont = {
	family: string
	// The thickness of the upright strokes, as a share of the size of the font.
	stem: number
}

// Every font is used at its only weight, so the family is enough to name it.
export function fontOf(family: string, pixels: number) {
	return `${pixels}px "${family}"`
}

export function measureInk(
	context: CanvasRenderingContext2D,
	{ family }: QuoteFont,
	text: string,
) {
	context.font = fontOf(family, PIXELS_PER_EM)
	const ink = context.measureText(text)
	return {
		left: ink.actualBoundingBoxLeft / PIXELS_PER_EM,
		width:
			(ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight) / PIXELS_PER_EM,
		up: ink.actualBoundingBoxAscent / PIXELS_PER_EM,
		down: ink.actualBoundingBoxDescent / PIXELS_PER_EM,
		// From the top of an HTML line that is 1em high.
		baseline:
			(1 +
				(ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) /
					PIXELS_PER_EM) /
			2,
	}
}

export function createContext2D() {
	const context = document.createElement("canvas").getContext("2d")
	if (context === null) {
		throw new Error("The quote needs a 2D canvas")
	}
	return context
}

// Draws one row of pixels through the middle of an "l", away from its serifs, and counts the ink.
function measureStem(family: string) {
	const context = createContext2D()
	context.canvas.width = PIXELS_PER_EM
	context.canvas.height = 1
	context.font = fontOf(family, PIXELS_PER_EM)
	context.fillText("l", PIXELS_PER_EM / 4, PIXELS_PER_EM * 0.35)
	const { data } = context.getImageData(0, 0, PIXELS_PER_EM, 1)
	const ink = data.reduce(
		(sum, value, index) => (index % 4 === 3 ? sum + value / 255 : sum),
		0,
	)
	return ink / PIXELS_PER_EM
}

const loaded = new Map<number, Promise<QuoteFont>>()

function loadFont(index: number) {
	const file = QUOTE_FONTS[index]?.file ?? QUOTE_FONTS[0].file
	const loading =
		loaded.get(index) ??
		new FontFace(file, `url(/fonts/${file}.woff2)`).load().then((face) => {
			document.fonts.add(face)
			return { family: file, stem: measureStem(file) }
		})
	loaded.set(index, loading)
	return loading
}

// While another font loads, the words keep the last one.
export function useQuoteFont(index: number) {
	const [font, setFont] = useState<QuoteFont>()
	useEffect(() => {
		let isCurrent = true
		loadFont(index).then((next) => {
			if (isCurrent) {
				setFont(next)
			}
		})
		return () => {
			isCurrent = false
		}
	}, [index])
	return font
}

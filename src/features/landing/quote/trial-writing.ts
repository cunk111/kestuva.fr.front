import { QUOTE_WRITING, type QuoteWriting } from "./quote-font"
import type { QuoteSettings } from "./quote-settings"
import { QUOTE_LINES } from "./quote-words"

// The typefaces of the trial of PR 46, for the panel of settings only. Each one is reduced to the
// letters of the Quote.
export const TRIAL_FONTS = [
	{
		label: "Noto Serif Thin",
		file: new URL("./trial-fonts/noto-serif-100.woff2", import.meta.url),
	},
	{
		label: "Noto Serif ExtraLight",
		file: new URL("./trial-fonts/noto-serif-200.woff2", import.meta.url),
	},
	{
		label: "Roboto Serif Thin",
		file: new URL("./trial-fonts/roboto-serif-100.woff2", import.meta.url),
	},
	{
		label: "Source Serif ExtraLight",
		file: new URL("./trial-fonts/quote-extralight.woff2", import.meta.url),
	},
	// The typeface of the site.
	{ label: "Noto Serif Display Thin", file: undefined },
	{
		label: "Fraunces Thin",
		file: new URL("./trial-fonts/fraunces-100.woff2", import.meta.url),
	},
	{
		label: "Newsreader ExtraLight",
		file: new URL("./trial-fonts/newsreader-200.woff2", import.meta.url),
	},
] as const

// The name of the typeface for the browser, once it has loaded.
async function loadFamily(font: number) {
	const { label, file } = TRIAL_FONTS[font] ?? TRIAL_FONTS[0]
	if (file === undefined) {
		await document.fonts.load(`1em ${QUOTE_WRITING.fontFamily}`)
		return QUOTE_WRITING.fontFamily
	}
	const family = `"${label}"`
	if (!Array.from(document.fonts).some((face) => face.family.includes(label))) {
		document.fonts.add(new FontFace(label, `url(${file.href})`))
	}
	await document.fonts.load(`1em ${family}`)
	return family
}

const PIXELS_PER_EM = 1000
// The signature is on 45 % of the width. Its strokes are a little thinner than those of the other
// lines.
const SIGNATURE_WIDTH = 0.45
const SIGNATURE_STROKE = 0.6

function createContext() {
	const context = document.createElement("canvas").getContext("2d")
	if (context === null) {
		throw new Error("The panel of settings needs a 2D canvas.")
	}
	return context
}

function measureInk(family: string, text: string) {
	const context = createContext()
	context.font = `${PIXELS_PER_EM}px ${family}`
	const ink = context.measureText(text)
	return {
		width:
			(ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight) / PIXELS_PER_EM,
		ascent: ink.actualBoundingBoxAscent / PIXELS_PER_EM,
		// From the top of a line of text that is 1em high.
		baseline:
			(1 +
				(ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) /
					PIXELS_PER_EM) /
			2,
	}
}

// How thick the upright strokes are: draws one row of pixels through the middle of an "l", away from
// its serifs, and counts the ink.
function measureStroke(family: string) {
	const context = createContext()
	context.canvas.width = PIXELS_PER_EM
	context.canvas.height = 1
	context.font = `${PIXELS_PER_EM}px ${family}`
	context.fillText("l", PIXELS_PER_EM / 4, PIXELS_PER_EM * 0.35)
	const { data } = context.getImageData(0, 0, PIXELS_PER_EM, 1)
	const ink = data.reduce(
		(sum, value, index) => (index % 4 === 3 ? sum + value / 255 : sum),
		0,
	)
	return ink / PIXELS_PER_EM
}

// What quote-words.ts holds for the site, measured in the browser for any typeface of the panel.
export async function measureWriting({
	font,
	isLowerCase,
	stretch,
}: Pick<
	QuoteSettings,
	"font" | "isLowerCase" | "stretch"
>): Promise<QuoteWriting> {
	const family = await loadFamily(font)
	const { first, second, signature } = QUOTE_LINES
	const text = isLowerCase ? first.text.toLowerCase() : first.text
	const stroke = measureStroke(family)
	const ink = {
		first: measureInk(family, text),
		second: measureInk(family, second.text),
		signature: measureInk(family, signature.text),
	}
	// Both lines have the same width, so the narrowest is the largest: the other gets an outline.
	const narrowest = Math.min(ink.first.width, ink.second.width)
	return {
		fontFamily: family,
		lines: {
			first: {
				...first,
				text,
				size: 1 / ink.first.width,
				outline: stroke * (ink.first.width / narrowest - 1),
				stretch: {
					times: stretch / 100,
					ascent: ink.first.ascent,
					baseline: ink.first.baseline,
				},
			},
			second: {
				...second,
				size: 1 / ink.second.width,
				outline: stroke * (ink.second.width / narrowest - 1),
			},
			signature: {
				...signature,
				size: SIGNATURE_WIDTH / ink.signature.width,
				outline: Math.max(
					0,
					stroke *
						((SIGNATURE_STROKE * ink.signature.width) /
							(SIGNATURE_WIDTH * narrowest) -
							1),
				),
			},
		},
	}
}

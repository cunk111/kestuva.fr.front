import { useEffect, useMemo, useState } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"
import { quoteFont } from "../quote/quote-font"
import type { QuoteSettings } from "../quote/quote-settings"
import {
	FIRST_LINE,
	SECOND_LINE,
	SIGNATURE,
	WIDE_SCREEN_COLORS,
} from "../quote/quote-words"
import type { Theme } from "../theme/theme"
import { FaceCamera } from "./face-camera"
import { quotePlace } from "./quote-place"

// The width of the words in the picture: enough for the largest screens.
const PIXELS_WIDE = 2048
// Around the words, for their halo.
const MARGIN = 160
// Between two lines, as a share of the width.
const GAP = 0.07

const { fontFamily } = quoteFont.style

function drawWords(theme: Theme) {
	const canvas = document.createElement("canvas")
	const context = canvas.getContext("2d")
	if (context === null) {
		throw new Error("The Quote needs a 2D canvas.")
	}
	const { words, signature, halo } = WIDE_SCREEN_COLORS[theme]
	const gap = GAP * PIXELS_WIDE
	let bottom = MARGIN - gap
	const lines = [
		{ line: FIRST_LINE, color: words },
		{ line: SECOND_LINE, color: words },
		{ line: SIGNATURE, color: signature },
	].map(({ line, color }) => {
		const pixels = line.size * PIXELS_WIDE
		const font = `${pixels}px ${fontFamily}`
		context.font = font
		const ink = context.measureText(line.text)
		bottom += gap + ink.actualBoundingBoxAscent
		return {
			...line,
			color,
			pixels,
			font,
			// The ink of the three lines ends at the same place.
			start: MARGIN + PIXELS_WIDE - ink.actualBoundingBoxRight,
			baseline: bottom,
		}
	})
	canvas.width = PIXELS_WIDE + 2 * MARGIN
	canvas.height = Math.ceil(bottom + MARGIN)

	const write = (
		{ text, font, outline, pixels, start, baseline }: (typeof lines)[number],
		color: string,
	) => {
		context.font = font
		context.fillStyle = color
		context.fillText(text, start, baseline)
		if (outline > 0) {
			context.strokeStyle = color
			context.lineWidth = outline * pixels
			context.strokeText(text, start, baseline)
		}
	}
	// The halos first: that of a line must not cover the letters of another.
	if (halo !== undefined) {
		context.shadowColor = halo
		for (const line of lines) {
			for (const { blur, layers } of line.halo) {
				context.shadowBlur = blur * line.pixels
				for (let layer = 0; layer < layers; layer += 1) {
					write(line, halo)
				}
			}
		}
		context.shadowColor = "transparent"
	}
	for (const line of lines) {
		write(line, line.color)
	}
	const texture = new CanvasTexture(canvas)
	texture.colorSpace = SRGBColorSpace
	// Sharp when the view turns and the words are seen from the side.
	texture.anisotropy = 8
	return texture
}

// A canvas does not wait for a typeface: it would draw the words in another one.
function useTypeface() {
	const [isLoaded, setIsLoaded] = useState(false)
	useEffect(() => {
		let isShown = true
		document.fonts.load(`1em ${fontFamily}`).then(
			() => {
				if (isShown) {
					setIsLoaded(true)
				}
			},
			// Without its typeface, the scene has no Quote. Its description still gives the words.
			() => {},
		)
		return () => {
			isShown = false
		}
	}, [])
	return isLoaded
}

// The Quote as an object of the scene: a flat picture with one visible side, which the volcano can
// hide (plan 005, D2, D8).
export function FloatingQuote({
	theme,
	startingAngle,
	settings,
}: {
	theme: Theme
	startingAngle: number
	settings: QuoteSettings
}) {
	const isLoaded = useTypeface()
	const words = useMemo(
		() => (isLoaded ? drawWords(theme) : undefined),
		[isLoaded, theme],
	)
	useEffect(() => () => words?.dispose(), [words])
	const { position, turn } = quotePlace(startingAngle, settings)
	if (words === undefined) {
		return null
	}
	const { width, height } = words.image
	// The width of the words, without the margins.
	const scale = settings.width / PIXELS_WIDE
	return (
		<mesh position={position} rotation={[0, turn, 0]}>
			<planeGeometry args={[width * scale, height * scale]} />
			<meshBasicMaterial map={words} transparent depthWrite={false} />
			{process.env.NODE_ENV === "development" && settings.facesCamera && (
				<FaceCamera turn={turn} />
			)}
		</mesh>
	)
}

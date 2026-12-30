import { useThree } from "@react-three/fiber"
import { useEffect, useMemo, useState } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"
import type { Theme } from "@/features/theme/theme"
import type { QuoteWriting } from "../quote/quote-font"
import type { QuoteSettings } from "../quote/quote-settings"
import { WIDE_SCREEN_COLORS } from "../quote/quote-words"
import { FaceCamera } from "./face-camera"
import { quotePlace } from "./quote-place"
import { QuoteRay } from "./quote-ray"

// The width of the words in the picture: enough for the largest screens.
const PIXELS_WIDE = 2048
// Around the words, for their halo.
const MARGIN = 160
// Between two lines, as a share of the width.
const GAP = 0.07

function createContext() {
	const context = document.createElement("canvas").getContext("2d")
	if (context === null) {
		throw new Error("The Quote needs a 2D canvas.")
	}
	return context
}

function drawWords(theme: Theme, { fontFamily, lines: writing }: QuoteWriting) {
	const context = createContext()
	const { canvas } = context
	const { words, signature, halo } = WIDE_SCREEN_COLORS[theme]
	const gap = GAP * PIXELS_WIDE
	let bottom = MARGIN - gap
	const lines = [
		{ line: writing.first, color: words },
		{ line: writing.second, color: words },
		{ line: writing.signature, color: signature },
	].map(({ line, color }) => {
		const pixels = line.size * PIXELS_WIDE
		const font = `${pixels}px ${fontFamily}`
		context.font = font
		const ink = context.measureText(line.text)
		const tall = line.stretch?.times ?? 1
		const baseline = bottom + gap + ink.actualBoundingBoxAscent * tall
		bottom = baseline + ink.actualBoundingBoxDescent * tall
		return {
			...line,
			color,
			pixels,
			font,
			// The ink of the three lines ends at the same place.
			start: MARGIN + PIXELS_WIDE - ink.actualBoundingBoxRight,
			baseline,
			tall,
		}
	})
	canvas.width = PIXELS_WIDE + 2 * MARGIN
	canvas.height = Math.ceil(bottom + MARGIN)

	const write = (
		context: CanvasRenderingContext2D,
		{
			text,
			font,
			outline,
			pixels,
			start,
			baseline,
			tall,
		}: (typeof lines)[number],
		color: string,
	) => {
		context.font = font
		context.fillStyle = color
		// Taller from the baseline upwards.
		context.setTransform(1, 0, 0, tall, 0, baseline)
		context.fillText(text, start, 0)
		if (outline > 0) {
			context.strokeStyle = color
			context.lineWidth = outline * pixels
			context.strokeText(text, start, 0)
		}
	}
	// The halos first: that of a line must not cover the letters of another.
	if (halo !== undefined) {
		// A blur is slow to draw and a copy is not: each one is drawn once, then copied for its layers.
		const blurred = createContext()
		for (const line of lines) {
			for (const { blur, layers } of line.halo) {
				// This also empties it.
				blurred.canvas.width = canvas.width
				blurred.canvas.height = canvas.height
				blurred.shadowColor = halo
				blurred.shadowBlur = blur * line.pixels
				write(blurred, line, halo)
				for (let layer = 0; layer < layers; layer += 1) {
					context.drawImage(blurred.canvas, 0, 0)
				}
			}
		}
	}
	for (const line of lines) {
		write(context, line, line.color)
	}
	const texture = new CanvasTexture(canvas)
	texture.colorSpace = SRGBColorSpace
	// Sharp when the view turns and the words are seen from the side.
	texture.anisotropy = 8
	return texture
}

// A canvas does not wait for a typeface: it would draw the words in another one.
function useTypeface(fontFamily: string) {
	const [loaded, setLoaded] = useState<string>()
	useEffect(() => {
		let isShown = true
		document.fonts.load(`1em ${fontFamily}`).then(
			() => {
				if (isShown) {
					setLoaded(fontFamily)
				}
			},
			// Without its typeface, the scene has no Quote. Its description still gives the words.
			() => {},
		)
		return () => {
			isShown = false
		}
	}, [fontFamily])
	return loaded === fontFamily
}

// The Quote as an object of the scene: a flat picture with one visible side, which the volcano can
// hide (plan 005, D2, D8).
export function FloatingQuote({
	theme,
	startingAngle,
	settings,
	writing,
}: {
	theme: Theme
	startingAngle: number
	settings: QuoteSettings
	writing: QuoteWriting
}) {
	const isLoaded = useTypeface(writing.fontFamily)
	const words = useMemo(
		() => (isLoaded ? drawWords(theme, writing) : undefined),
		[isLoaded, theme, writing],
	)
	useEffect(() => () => words?.dispose(), [words])
	const aspect = useThree(({ size }) => size.width / size.height)
	const place = quotePlace(startingAngle, settings, aspect)
	if (words === undefined) {
		return null
	}
	const { width, height } = words.image
	// The width of the words, without the margins.
	const scale = place.width / PIXELS_WIDE
	return (
		<>
			<mesh position={place.position} rotation={[0, place.turn, 0]}>
				<planeGeometry args={[width * scale, height * scale]} />
				<meshBasicMaterial map={words} transparent depthWrite={false} />
				{process.env.NODE_ENV === "development" && settings.facesCamera && (
					<FaceCamera turn={place.turn} />
				)}
			</mesh>
			{process.env.NODE_ENV === "development" && settings.hasRay && (
				<QuoteRay
					x={place.position[0]}
					z={place.position[2]}
					top={place.position[1] - (height * scale) / 2}
					width={place.width}
				/>
			)}
		</>
	)
}

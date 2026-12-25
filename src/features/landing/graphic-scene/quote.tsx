import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { CanvasTexture, type Mesh, SRGBColorSpace } from "three"
import { directionAt, turnToStartingView } from "../starting-view"
import type { Theme } from "../theme/theme"
import {
	AUTHOR,
	createContext2D,
	fontOf,
	measureInk,
	type QuoteFont,
	useQuoteFont,
} from "./quote-font"
import { useQuoteLook } from "./quote-look"
import { setting } from "./quote-setting"

// Throwaway trial, not covered by a spec: the quote floats far out at sea, as a cartouche.
// Every value can be tried in the address, for example /?width=50&angle=10&height=14

const PIXELS_WIDE = 2048
const MARGIN = 16
// The space between the two lines, as a share of the width.
const GAP = 0.07
const COLORS: Readonly<Record<Theme, string>> = {
	Day: "#17566f",
	Dusk: "#3b1d4a",
	Night: "#eef3ff",
}

// Both lines are stretched to the same width. The first one is larger, so its strokes would be
// thicker: the second one gets an outline that makes up for the difference.
function drawWords(
	font: QuoteFont,
	lines: readonly string[],
	// How many times taller the first line is.
	stretch: number,
) {
	const context = createContext2D()
	const { canvas } = context
	const measured = [
		...lines.map((text) => ({ text, shareOfWidth: 1, shareOfStem: 1 })),
		AUTHOR,
	].map(({ text, shareOfWidth, shareOfStem }, index) => {
		const tall = index === 0 ? stretch : 1
		const ink = measureInk(context, font, text)
		const size = (PIXELS_WIDE * shareOfWidth) / ink.width
		return {
			text,
			size,
			shareOfStem,
			// From the left edge of the texture, so that the ink ends at its right margin.
			start: MARGIN + PIXELS_WIDE * (1 - shareOfWidth) + ink.left * size,
			up: ink.up * size * tall,
			down: ink.down * size * tall,
			tall,
		}
	})
	const thickest = Math.max(...measured.map(({ size }) => size * font.stem))
	const gap = PIXELS_WIDE * GAP
	const inkHeight = measured.reduce(
		(sum, { up, down }) => sum + up + down + gap,
		-gap,
	)
	canvas.width = PIXELS_WIDE + 2 * MARGIN
	canvas.height = Math.ceil(inkHeight) + 2 * MARGIN
	context.fillStyle = "#ffffff"
	context.strokeStyle = "#ffffff"
	let top = MARGIN
	for (const { text, size, start, up, down, tall, shareOfStem } of measured) {
		context.font = fontOf(font.family, size)
		// Around the baseline.
		context.setTransform(1, 0, 0, tall, 0, top + up)
		context.fillText(text, start, 0)
		const outline = thickest * shareOfStem - size * font.stem
		if (outline > 0) {
			context.lineWidth = outline
			context.strokeText(text, start, 0)
		}
		top += up + down + gap
	}
	const texture = new CanvasTexture(canvas)
	texture.colorSpace = SRGBColorSpace
	texture.anisotropy = 8
	return { texture, aspect: canvas.width / canvas.height }
}

export function Quote({
	theme,
	startingAngle,
}: {
	theme: Theme
	startingAngle: number
}) {
	const {
		isHtml,
		isLowerCase,
		facesCamera,
		size,
		height,
		font: fontIndex,
	} = useQuoteLook()
	const font = useQuoteFont(fontIndex)

	// A phone shows only 17° of the horizon: the words go closer to the middle. Its camera stands farther
	// and higher, so the horizon is higher too.
	const isPortrait = useThree(({ size }) => size.width < size.height)
	const drawn = useMemo(
		() =>
			font !== undefined
				? drawWords(
						font,
						[isLowerCase ? "no man" : "NO MAN", "is an island"],
						height / 100,
					)
				: undefined,
		[font, isLowerCase, height],
	)
	// The Height slider draws many textures.
	useEffect(() => () => drawn?.texture.dispose(), [drawn])
	const [x, , z] = turnToStartingView(
		directionAt(setting("angle", isPortrait ? 2.7 : 6), 0),
		startingAngle,
	)
	const mesh = useRef<Mesh>(null)
	// Facing the camera, the words stay parallel to the screen: upright and never slanted, even at its
	// edges. Otherwise they face the island. TurningCamera has already moved the camera.
	useFrame(({ camera }) => {
		if (facesCamera) {
			mesh.current?.quaternion.copy(camera.quaternion)
		} else {
			mesh.current?.rotation.set(0, Math.atan2(-x, -z), 0)
		}
	})
	// While paused, a picture is drawn only when asked for.
	const invalidate = useThree((state) => state.invalidate)
	// biome-ignore lint/correctness/useExhaustiveDependencies: another look needs a new picture.
	useEffect(() => invalidate(), [facesCamera, invalidate])

	if (isHtml || drawn === undefined) {
		return null
	}

	const distance = setting("distance", 170)
	const width = (setting("width", isPortrait ? 27 : 28) * size) / 100
	return (
		<mesh
			ref={mesh}
			position={[
				x * distance,
				setting("height", isPortrait ? 20.3 : 15.6),
				z * distance,
			]}
		>
			<planeGeometry args={[width, width / drawn.aspect]} />
			<meshBasicMaterial
				map={drawn.texture}
				color={COLORS[theme]}
				transparent
				depthWrite={false}
			/>
		</mesh>
	)
}

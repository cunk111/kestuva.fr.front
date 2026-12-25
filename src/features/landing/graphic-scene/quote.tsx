import { useThree } from "@react-three/fiber"
import { useEffect, useMemo, useState } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"
import { directionAt, turnToStartingView } from "../starting-view"
import type { Theme } from "../theme/theme"

// Throwaway trial, not covered by a spec: the quote floats far out at sea.
// Every value can be tried in the address, for example /?angle=20&size=12&height=14

const WORDS = "no man is an island"
const FONT = "Quote"
const PIXELS_PER_EM = 256
const LINE_HEIGHT = 1.05
const COLORS: Readonly<Record<Theme, string>> = {
	Day: "#17566f",
	Dusk: "#3b1d4a",
	Night: "#eef3ff",
}

function setting(name: string, standard: number) {
	const value = new URLSearchParams(window.location.search).get(name)
	return value === null ? standard : Number(value)
}

function drawWords(lines: readonly string[]) {
	const canvas = document.createElement("canvas")
	const context = canvas.getContext("2d")
	if (context === null) {
		throw new Error("The quote needs a 2D canvas")
	}
	const font = `100 ${PIXELS_PER_EM}px ${FONT}`
	context.font = font
	const margin = PIXELS_PER_EM / 8
	const widest = Math.max(
		...lines.map((line) => context.measureText(line).width),
	)
	canvas.width = Math.ceil(widest + 2 * margin)
	canvas.height = Math.ceil(PIXELS_PER_EM * LINE_HEIGHT * lines.length)
	// Resizing a canvas resets its font.
	context.font = font
	context.fillStyle = "#ffffff"
	for (const [index, line] of lines.entries()) {
		context.fillText(line, margin, PIXELS_PER_EM * (0.8 + index * LINE_HEIGHT))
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
	const [isFontReady, setIsFontReady] = useState(false)
	useEffect(() => {
		new FontFace(FONT, "url(/fonts/noto-serif-thin.woff2)", { weight: "100" })
			.load()
			.then((font) => {
				document.fonts.add(font)
				setIsFontReady(true)
			})
	}, [])

	// A phone shows only 17° of the horizon: smaller words, in the middle. Its camera stands farther
	// and higher, so the horizon is higher too.
	const isPortrait = useThree(({ size }) => size.width < size.height)
	const lineCount = setting("lines", 1)
	const drawn = useMemo(
		() =>
			isFontReady
				? drawWords(lineCount === 2 ? ["no man", "is an island"] : [WORDS])
				: undefined,
		[isFontReady, lineCount],
	)
	if (drawn === undefined) {
		return null
	}

	const distance = setting("distance", 170)
	const size = setting("size", isPortrait ? 6.6 : 9)
	const [x, , z] = turnToStartingView(
		directionAt(setting("angle", isPortrait ? 0 : 9), 0),
		startingAngle,
	)
	const tall = size * LINE_HEIGHT * lineCount
	return (
		<mesh
			position={[
				x * distance,
				setting("height", isPortrait ? 17 : 12),
				z * distance,
			]}
			rotation={[0, Math.atan2(-x, -z), 0]}
		>
			<planeGeometry args={[tall * drawn.aspect, tall]} />
			<meshBasicMaterial
				map={drawn.texture}
				color={COLORS[theme]}
				transparent
				depthWrite={false}
			/>
		</mesh>
	)
}

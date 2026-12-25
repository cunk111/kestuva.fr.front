import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import { CanvasTexture, type Mesh, SRGBColorSpace } from "three"
import { directionAt, turnToStartingView } from "../starting-view"
import type { Theme } from "../theme/theme"
import type { QuoteLook } from "./quote-toggles"

// Throwaway trial, not covered by a spec: the quote floats far out at sea, as a cartouche.
// Every value can be tried in the address, for example /?width=50&angle=10&height=14

const FONT = "Quote"
const PIXELS_WIDE = 2048
const MARGIN = 16
// The space between the two lines, as a share of the width.
const GAP = 0.07
// The thickness of the upright strokes of this font, as a share of its size.
const STEM = 0.028
const COLORS: Readonly<Record<Theme, string>> = {
	Day: "#17566f",
	Dusk: "#3b1d4a",
	Night: "#eef3ff",
}

function setting(name: string, standard: number) {
	const value = new URLSearchParams(window.location.search).get(name)
	return value === null ? standard : Number(value)
}

// Both lines are stretched to the same width. The first one is larger, so its strokes would be
// thicker: the second one gets an outline that makes up for the difference.
function drawWords(lines: readonly [string, string]) {
	const canvas = document.createElement("canvas")
	const context = canvas.getContext("2d")
	if (context === null) {
		throw new Error("The quote needs a 2D canvas")
	}
	const measured = lines.map((text) => {
		context.font = `100 1000px ${FONT}`
		const ink = context.measureText(text)
		const size =
			PIXELS_WIDE / (ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight)
		return {
			text,
			size: size * 1000,
			left: ink.actualBoundingBoxLeft * size,
			up: ink.actualBoundingBoxAscent * size,
			down: ink.actualBoundingBoxDescent * size,
		}
	})
	const thickest = Math.max(...measured.map(({ size }) => size * STEM))
	const gap = PIXELS_WIDE * GAP
	const inkHeight = measured.reduce((sum, { up, down }) => sum + up + down, gap)
	canvas.width = PIXELS_WIDE + 2 * MARGIN
	canvas.height = Math.ceil(inkHeight) + 2 * MARGIN
	context.fillStyle = "#ffffff"
	context.strokeStyle = "#ffffff"
	let top = MARGIN
	for (const { text, size, left, up, down } of measured) {
		// Resizing a canvas resets its font.
		context.font = `100 ${size}px ${FONT}`
		context.fillText(text, MARGIN + left, top + up)
		const outline = thickest - size * STEM
		if (outline > 0) {
			context.lineWidth = outline
			context.strokeText(text, MARGIN + left, top + up)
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
	look: { isLowerCase, facesCamera },
}: {
	theme: Theme
	startingAngle: number
	look: QuoteLook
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

	// A phone shows only 17° of the horizon: the words go closer to the middle. Its camera stands farther
	// and higher, so the horizon is higher too.
	const isPortrait = useThree(({ size }) => size.width < size.height)
	const drawn = useMemo(
		() =>
			isFontReady
				? drawWords([isLowerCase ? "no man" : "NO MAN", "is an island"])
				: undefined,
		[isFontReady, isLowerCase],
	)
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

	if (drawn === undefined) {
		return null
	}

	const distance = setting("distance", 170)
	const width = setting("width", isPortrait ? 32 : 34)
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

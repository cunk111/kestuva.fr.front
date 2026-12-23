import { useMemo, useRef } from "react"
import {
	ExtrudeGeometry,
	type Mesh,
	type MeshBasicMaterial,
	Shape,
} from "three"
import { HUT_WINDOW } from "./hut"
import { groundHeight, HUT } from "./island-layout"
import { sleepBubbleAt } from "./motion"
import { useMotion } from "./scene-time"

const LETTER_COLOR = "#f4f1ff"

const LETTERS = [0, 1, 2, 3]
const LIFE_SECONDS = 9

// A "z" one unit high, centred on its middle.
function buildLetter() {
	const width = 0.42
	const stroke = 0.2
	const shape = new Shape()
	shape.moveTo(-width, 0.5)
	shape.lineTo(width, 0.5)
	shape.lineTo(width, 0.5 - stroke)
	shape.lineTo(-width + 0.3, -0.5 + stroke)
	shape.lineTo(width, -0.5 + stroke)
	shape.lineTo(width, -0.5)
	shape.lineTo(-width, -0.5)
	shape.lineTo(-width, -0.5 + stroke)
	shape.lineTo(width - 0.3, 0.5 - stroke)
	shape.lineTo(-width, 0.5 - stroke)
	shape.closePath()
	return new ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false })
}

function Letter({ index }: { index: number }) {
	const letter = useRef<Mesh>(null)
	const material = useRef<MeshBasicMaterial>(null)
	const geometry = useMemo(buildLetter, [])

	useMotion((time, { camera }) => {
		const { current } = letter
		if (!current?.parent || !material.current) {
			return
		}
		// Letters follow one another: each starts its life a quarter later than the one before it.
		const life = (time / LIFE_SECONDS + (index + 0.5) / LETTERS.length) % 1
		const { right, up, out, size, opacity } = sleepBubbleAt(life)
		current.position.set(
			HUT_WINDOW.x + right,
			HUT_WINDOW.y + up,
			HUT_WINDOW.z + out,
		)
		current.scale.setScalar(size)
		material.current.opacity = opacity

		// Turned towards the viewer, or it would be unreadable from the side.
		current.parent.getWorldQuaternion(current.quaternion).invert()
		current.quaternion.multiply(camera.quaternion)
		current.rotateZ(Math.sin(life * 7 + index) * 0.16)
	})

	return (
		<mesh ref={letter} geometry={geometry}>
			<meshBasicMaterial ref={material} color={LETTER_COLOR} transparent />
		</mesh>
	)
}

// The "zzzz" of whoever sleeps in the hut.
export function SleepBubbles() {
	return (
		<group
			position={[HUT.x, groundHeight(HUT), HUT.z]}
			rotation-y={HUT.rotation}
		>
			{LETTERS.map((index) => (
				<Letter key={index} index={index} />
			))}
		</group>
	)
}

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { ExtrudeGeometry, type Group, Shape } from "three"
import { HUT_WINDOW } from "./hut"
import { groundHeight, HUT } from "./island-layout"

const LETTER_COLOR = "#f4f1ff"

// From the window, out from under the roof, then up: how far each letter is from the window, and
// how big it has grown.
const LETTERS = [
	{ key: "first", right: 0.22, up: 0.12, out: 0.3, size: 0.2, tilt: 0.1 },
	{ key: "second", right: 0.62, up: 0.62, out: 0.9, size: 0.29, tilt: -0.14 },
	{ key: "third", right: 1.05, up: 1.2, out: 1.05, size: 0.4, tilt: 0.12 },
	{ key: "fourth", right: 1.3, up: 1.95, out: 1.05, size: 0.52, tilt: -0.1 },
]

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

function Letter({ size, tilt }: { size: number; tilt: number }) {
	const group = useRef<Group>(null)
	const geometry = useMemo(buildLetter, [])

	// Turned towards the viewer, or it would be unreadable from the side.
	useFrame(({ camera }) => {
		const { current } = group
		if (current?.parent) {
			current.parent.getWorldQuaternion(current.quaternion).invert()
			current.quaternion.multiply(camera.quaternion)
		}
	})

	return (
		<group ref={group}>
			<mesh geometry={geometry} scale={size} rotation-z={tilt}>
				<meshBasicMaterial color={LETTER_COLOR} />
			</mesh>
		</group>
	)
}

// The "zzzz" of whoever sleeps in the hut. Still until 001-T10.
export function SleepBubbles() {
	return (
		<group
			position={[HUT.x, groundHeight(HUT), HUT.z]}
			rotation-y={HUT.rotation}
		>
			{LETTERS.map(({ key, right, up, out, size, tilt }) => (
				<group
					key={key}
					position={[
						HUT_WINDOW.x + right,
						HUT_WINDOW.y + up,
						HUT_WINDOW.z + out,
					]}
				>
					<Letter size={size} tilt={tilt} />
				</group>
			))}
		</group>
	)
}

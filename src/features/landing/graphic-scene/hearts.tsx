import { useMemo, useRef } from "react"
import {
	DoubleSide,
	type Mesh,
	type MeshBasicMaterial,
	Shape,
	ShapeGeometry,
} from "three"
import { HEARTS, heartAt } from "./motion"
import { useMotion } from "./scene-time"

const PINK = "#ff86b4"

// A flat heart one unit high, centred on its middle.
function buildHeart() {
	const shape = new Shape()
	shape.moveTo(0, -0.5)
	shape.bezierCurveTo(-0.3, -0.24, -0.56, 0, -0.56, 0.22)
	shape.bezierCurveTo(-0.56, 0.42, -0.42, 0.5, -0.29, 0.5)
	shape.bezierCurveTo(-0.14, 0.5, -0.04, 0.4, 0, 0.27)
	shape.bezierCurveTo(0.04, 0.4, 0.14, 0.5, 0.29, 0.5)
	shape.bezierCurveTo(0.42, 0.5, 0.56, 0.42, 0.56, 0.22)
	shape.bezierCurveTo(0.56, 0, 0.3, -0.24, 0, -0.5)
	return new ShapeGeometry(shape, 5)
}

function Heart({ index }: { index: number }) {
	const heart = useRef<Mesh>(null)
	const material = useRef<MeshBasicMaterial>(null)
	const geometry = useMemo(buildHeart, [])
	useMotion((time, { camera }) => {
		if (!heart.current || !material.current) {
			return
		}
		const { x, y, z, size, opacity } = heartAt(index, time)
		heart.current.visible = opacity > 0
		heart.current.position.set(x, y, z)
		heart.current.scale.setScalar(size)
		material.current.opacity = opacity
		// Turned towards the viewer: it is flat.
		heart.current.quaternion.copy(camera.quaternion)
	})
	return (
		<mesh ref={heart} geometry={geometry}>
			<meshBasicMaterial
				ref={material}
				color={PINK}
				transparent
				side={DoubleSide}
			/>
		</mesh>
	)
}

export function Hearts() {
	return Array.from({ length: HEARTS }, (_, index) => index).map((index) => (
		<Heart key={index} index={index} />
	))
}

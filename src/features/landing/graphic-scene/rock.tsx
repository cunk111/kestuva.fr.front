import { useMemo } from "react"
import { IcosahedronGeometry, Vector3 } from "three"
import {
	assemble,
	between,
	createRandom,
	paint,
} from "@/features/low-poly/low-poly"
import { groundHeight, type ROCKS } from "./island-layout"

type RockPlace = (typeof ROCKS)[number]

const STONE = "#94908c"

// Cuts through a ball, as shares of its radius: each flattens one side, like a broken stone.
const CUTS = 9
const DEEPEST_CUT = 0.62
const LIGHTEST_CUT = 0.88

function buildRock({ size, seed }: RockPlace) {
	const random = createRandom(seed)
	const cuts = Array.from({ length: CUTS }, () => ({
		side: new Vector3(
			between(random, -1, 1),
			between(random, -0.3, 1),
			between(random, -1, 1),
		).normalize(),
		depth: between(random, DEEPEST_CUT, LIGHTEST_CUT),
	}))
	const geometry = new IcosahedronGeometry(1, 2)
	const position = geometry.getAttribute("position")
	const point = new Vector3()
	for (let vertex = 0; vertex < position.count; vertex += 1) {
		point.fromBufferAttribute(position, vertex)
		for (const { side, depth } of cuts) {
			point.addScaledVector(side, -Math.max(point.dot(side) - depth, 0))
		}
		position.setXYZ(vertex, point.x, point.y, point.z)
	}
	geometry.scale(size, size * between(random, 0.75, 1.05), size)
	return assemble([paint(geometry, STONE, { random, part: 0.04, face: 0.012 })])
}

export function Rock({ rock }: { rock: RockPlace }) {
	const geometry = useMemo(() => buildRock(rock), [rock])
	return (
		<mesh
			geometry={geometry}
			// Partly buried in the sand.
			position={[rock.x, groundHeight(rock) + rock.size * 0.2, rock.z]}
			rotation-y={rock.rotation}
			castShadow
			receiveShadow
		>
			<meshLambertMaterial vertexColors flatShading />
		</mesh>
	)
}

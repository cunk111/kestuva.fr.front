import { useMemo, useRef } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	DoubleSide,
	IcosahedronGeometry,
	type ShaderMaterial,
} from "three"
import { between, createRandom } from "@/features/low-poly/low-poly"
import { LAKE_LEVEL, WATERFALL } from "./island-layout"
import { FOAM_FACETS, foamAt } from "./motion"
import { useMotion } from "./scene-time"
import type { ThemeSettings } from "./theme-settings"
import { GROOVE_ANGLE, type Point } from "./volcano-shape"
import {
	SPRING_HEIGHT,
	waterfallHalfWidth,
	waterfallPath,
} from "./waterfall-shape"

type Colors = ThemeSettings["lake"]

const OUTWARDS = { x: Math.cos(GROOVE_ANGLE), z: Math.sin(GROOVE_ANGLE) }

// Shares of the half width. The middle stands out, so that the water looks thick.
const COLUMNS = [-1, -0.5, 0, 0.5, 1]
const BULGE = 0.07
// How far back into the cave the water starts.
const INSIDE_CAVE = 0.5

function buildRibbon() {
	const path = waterfallPath()
	const spring = path[0]
	if (spring === undefined) {
		throw new Error("The waterfall has no spring.")
	}
	const inCave: Point = {
		x: spring.x - OUTWARDS.x * INSIDE_CAVE,
		y: SPRING_HEIGHT + 0.03,
		z: spring.z - OUTWARDS.z * INSIDE_CAVE,
	}
	let fall = 0
	let last = inCave
	const rows = [inCave, ...path].map((middle, row) => {
		fall += Math.hypot(middle.x - last.x, middle.y - last.y, middle.z - last.z)
		last = middle
		const halfWidth = waterfallHalfWidth(row === 0 ? spring : middle)
		return COLUMNS.map((across) => {
			const side = across * halfWidth
			const out = (1 - across * across) * BULGE
			return {
				position: [
					middle.x + OUTWARDS.x * out + OUTWARDS.z * side,
					middle.y,
					middle.z + OUTWARDS.z * out - OUTWARDS.x * side,
				],
				flow: [across, fall],
			}
		})
	})
	const corners = rows.slice(1).flatMap((lower, row) =>
		lower.slice(1).flatMap((lowerRight, column) => {
			const upperLeft = rows[row]?.[column]
			const upperRight = rows[row]?.[column + 1]
			const lowerLeft = lower[column]
			if (!(upperLeft && upperRight && lowerLeft)) {
				throw new Error("A row of the waterfall has no points.")
			}
			return [
				upperLeft,
				lowerLeft,
				upperRight,
				upperRight,
				lowerLeft,
				lowerRight,
			]
		}),
	)
	return new BufferGeometry()
		.setAttribute(
			"position",
			new BufferAttribute(
				new Float32Array(corners.flatMap(({ position }) => position)),
				3,
			),
		)
		.setAttribute(
			"flow",
			new BufferAttribute(
				new Float32Array(corners.flatMap(({ flow }) => flow)),
				2,
			),
		)
}

const ribbonVertexShader = /* glsl */ `
	// From -1 to 1 across the water, then the distance from the spring.
	attribute vec2 flow;
	varying vec2 vFlow;

	void main() {
		vFlow = flow;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`

const ribbonFragmentShader = /* glsl */ `
	uniform vec3 shallow;
	uniform vec3 deep;
	uniform vec3 foam;
	uniform float time;
	varying vec2 vFlow;

	const float STRIPES = 9.0;

	float hash(float n) {
		return fract(sin(n * 127.1) * 43758.5453);
	}

	void main() {
		// Stripes side by side, each with its own shade, its own pace and its own breaks.
		float stripe = floor((vFlow.x + 1.0) * 0.5 * STRIPES);
		float own = hash(stripe + 1.0);
		float along = vFlow.y * (0.55 + own * 0.3) - time * (0.75 + own * 0.35) + own * 9.0;
		float streak = smoothstep(0.1, 0.32, abs(fract(along) - 0.5));

		vec3 water = mix(deep, shallow, 0.45 + 0.4 * own);
		vec3 color = mix(water, foam, 0.25 + 0.65 * streak);
		// It whitens where it breaks on the lake.
		color = mix(color, foam, smoothstep(3.6, 4.7, vFlow.y) * 0.6);
		// It comes out of the dark.
		color *= smoothstep(0.05, 0.55, vFlow.y);

		gl_FragColor = vec4(color, 1.0);
		#include <colorspace_fragment>
	}
`

function Ribbon({ colors }: { colors: Colors }) {
	const geometry = useMemo(buildRibbon, [])
	const material = useRef<ShaderMaterial>(null)
	const uniforms = useMemo(
		() => ({
			shallow: { value: new Color(colors.shallow) },
			deep: { value: new Color(colors.deep) },
			foam: { value: new Color(colors.foam) },
			time: { value: 0 },
		}),
		[colors],
	)
	useMotion((time) => {
		const current = material.current?.uniforms.time
		if (current) {
			current.value = time
		}
	})
	return (
		<mesh geometry={geometry}>
			<shaderMaterial
				ref={material}
				vertexShader={ribbonVertexShader}
				fragmentShader={ribbonFragmentShader}
				uniforms={uniforms}
				side={DoubleSide}
			/>
		</mesh>
	)
}

function buildFoam() {
	const random = createRandom(93)
	const positions: number[] = []
	const indexes: number[] = []
	const width = waterfallHalfWidth({ ...WATERFALL.to, y: LAKE_LEVEL })
	for (let index = 0; index < FOAM_FACETS; index += 1) {
		const side = between(random, -1.25, 1.25) * width
		const out = between(random, -0.3, 0.42) * (1.3 - Math.abs(side))
		const size = between(random, 0.07, 0.17)
		const lump = new IcosahedronGeometry(size, 0)
			.rotateX(between(random, 0, 3))
			.rotateY(between(random, 0, 3))
			.scale(1, 0.75, 1)
			.translate(
				WATERFALL.to.x + OUTWARDS.x * out + OUTWARDS.z * side,
				LAKE_LEVEL + size * 0.15,
				WATERFALL.to.z + OUTWARDS.z * out - OUTWARDS.x * side,
			)
			.getAttribute("position")
		positions.push(...lump.array)
		indexes.push(...Array.from({ length: lump.count }, () => index))
	}
	return new BufferGeometry()
		.setAttribute(
			"position",
			new BufferAttribute(new Float32Array(positions), 3),
		)
		.setAttribute(
			"foamIndex",
			new BufferAttribute(new Float32Array(indexes), 1),
		)
}

const foamVertexShader = /* glsl */ `
	uniform float brightness[${FOAM_FACETS}];
	attribute float foamIndex;
	varying vec3 vWorld;
	flat varying float vBrightness;

	void main() {
		vBrightness = brightness[int(foamIndex + 0.5)];
		vec4 world = modelMatrix * vec4(position, 1.0);
		vWorld = world.xyz;
		gl_Position = projectionMatrix * viewMatrix * world;
	}
`

const foamFragmentShader = /* glsl */ `
	uniform vec3 shallow;
	uniform vec3 foam;
	varying vec3 vWorld;
	flat varying float vBrightness;

	void main() {
		vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
		float light = 0.9 + 0.12 * dot(normal, normalize(vec3(-0.5, 0.8, 0.35)));
		gl_FragColor = vec4(mix(shallow, foam, vBrightness) * light, 1.0);
		#include <colorspace_fragment>
	}
`

function Foam({ colors }: { colors: Colors }) {
	const geometry = useMemo(buildFoam, [])
	const material = useRef<ShaderMaterial>(null)
	const uniforms = useMemo(
		() => ({
			shallow: { value: new Color(colors.shallow) },
			foam: { value: new Color(colors.foam) },
			brightness: { value: Array.from({ length: FOAM_FACETS }, () => 0) },
		}),
		[colors],
	)
	useMotion((time) => {
		const current = material.current?.uniforms.brightness
		if (current) {
			for (let index = 0; index < FOAM_FACETS; index += 1) {
				current.value[index] = foamAt(index, time)
			}
		}
	})
	return (
		<mesh geometry={geometry}>
			<shaderMaterial
				ref={material}
				vertexShader={foamVertexShader}
				fragmentShader={foamFragmentShader}
				uniforms={uniforms}
			/>
		</mesh>
	)
}

export function Waterfall({ colors }: { colors: Colors }) {
	return (
		<>
			<Ribbon colors={colors} />
			<Foam colors={colors} />
		</>
	)
}

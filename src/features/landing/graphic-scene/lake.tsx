import { useMemo, useRef } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	type ShaderMaterial,
	Vector2,
} from "three"
import { between, createRandom } from "@/features/low-poly/low-poly"
import { LAKE, LAKE_LEVEL, VOLCANO, WATERFALL } from "./island-layout"
import { useMotion } from "./scene-time"
import type { ThemeSettings } from "./theme-settings"

const RINGS = 11
const SECTORS = 32
// Wider than the hollow of the sand, which hides the edge and draws the shore.
const WATER_RADIUS = LAKE.radius * 1.12

const LAVA_LIGHT = "#ff7a2e"

function buildWater() {
	const random = createRandom(81)
	const rings = Array.from({ length: RINGS + 1 }, (_, ring) =>
		Array.from({ length: SECTORS }, (_, sector) => {
			const jitter = ring > 0 && ring < RINGS ? 0.3 : 0
			const shift = (ring % 2) / 2 + between(random, -jitter, jitter)
			const angle = ((sector + shift) / SECTORS) * 2 * Math.PI
			const radius =
				((ring + between(random, -jitter, jitter)) / RINGS) * WATER_RADIUS
			return [
				LAKE.x + Math.cos(angle) * radius,
				LAKE.z + Math.sin(angle) * radius,
			] as const
		}),
	)
	const positions: number[] = []
	const centres: number[] = []
	for (const [ring, outer] of rings.slice(1).entries()) {
		const inner = rings[ring] ?? []
		for (const [sector, far] of outer.entries()) {
			const nextFar = outer[(sector + 1) % SECTORS]
			const near = inner[sector]
			const nextNear = inner[(sector + 1) % SECTORS]
			if (!(nextFar && near && nextNear)) {
				throw new Error("A ring of the lake has no points.")
			}
			for (const facet of [
				[near, nextFar, far],
				[near, nextNear, nextFar],
			]) {
				const x = facet.reduce((sum, point) => sum + point[0], 0) / 3
				const z = facet.reduce((sum, point) => sum + point[1], 0) / 3
				for (const point of facet) {
					positions.push(point[0], LAKE_LEVEL, point[1])
					centres.push(x, z)
				}
			}
		}
	}
	return new BufferGeometry()
		.setAttribute(
			"position",
			new BufferAttribute(new Float32Array(positions), 3),
		)
		.setAttribute(
			"facetCentre",
			new BufferAttribute(new Float32Array(centres), 2),
		)
}

const vertexShader = /* glsl */ `
	attribute vec2 facetCentre;
	flat varying vec2 vCentre;

	void main() {
		vCentre = facetCentre;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`

const fragmentShader = /* glsl */ `
	uniform vec3 shallow;
	uniform vec3 deep;
	uniform vec3 foam;
	uniform vec3 lavaLight;
	uniform float lavaStrength;
	uniform vec2 middle;
	uniform vec2 volcano;
	uniform vec2 foot;
	uniform float time;
	flat varying vec2 vCentre;

	float hash(vec2 p) {
		return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
	}

	void main() {
		// One flat colour per facet, as for the sea.
		float fromMiddle = distance(vCentre, middle) / ${LAKE.radius.toFixed(2)};
		float fromFoot = distance(vCentre, foot);
		vec3 color = mix(deep, shallow, smoothstep(0.35, 0.95, fromMiddle) * 0.8);
		// The falling water stirs the lake and makes it paler.
		color = mix(color, shallow, 0.7 * (1.0 - smoothstep(0.4, 2.2, fromFoot)));

		// Slow rings leave the foot of the waterfall and fade on their way.
		float ring = sin(fromFoot * 7.0 - time * 1.5 + hash(vCentre) * 1.6);
		color *= 1.0 + 0.09 * ring * (1.0 - smoothstep(0.6, 3.0, fromFoot));
		color *= 0.95 + 0.1 * hash(vCentre * 3.1);

		// White water spreads like a fan from the foot. Its edge is broken, and the rings move it.
		float white = 1.0 - smoothstep(0.2, 1.6, fromFoot);
		white += 0.5 * (hash(vCentre * 5.7) - 0.5) + 0.1 * ring;
		color = mix(color, foam, 0.9 * smoothstep(0.4, 0.75, white));

		float nearLava = 1.0 - smoothstep(${(VOLCANO.radius - 0.9).toFixed(2)}, ${(VOLCANO.radius + 1.2).toFixed(2)}, distance(vCentre, volcano));
		color = mix(color, lavaLight, nearLava * lavaStrength);

		gl_FragColor = vec4(color, 1.0);
		#include <colorspace_fragment>
	}
`

export function Lake({
	colors,
	isLavaLighting,
}: {
	colors: ThemeSettings["lake"]
	isLavaLighting: boolean
}) {
	const geometry = useMemo(buildWater, [])
	const material = useRef<ShaderMaterial>(null)
	const uniforms = useMemo(
		() => ({
			shallow: { value: new Color(colors.shallow) },
			deep: { value: new Color(colors.deep) },
			foam: { value: new Color(colors.foam) },
			lavaLight: { value: new Color(LAVA_LIGHT) },
			lavaStrength: { value: isLavaLighting ? 0.38 : 0 },
			middle: { value: new Vector2(LAKE.x, LAKE.z) },
			volcano: { value: new Vector2(VOLCANO.x, VOLCANO.z) },
			foot: { value: new Vector2(WATERFALL.to.x, WATERFALL.to.z) },
			time: { value: 0 },
		}),
		[colors, isLavaLighting],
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
				vertexShader={vertexShader}
				fragmentShader={fragmentShader}
				uniforms={uniforms}
			/>
		</mesh>
	)
}

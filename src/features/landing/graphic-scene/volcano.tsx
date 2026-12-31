import { useMemo, useRef } from "react"
import {
	AdditiveBlending,
	BufferAttribute,
	BufferGeometry,
	Color,
	MathUtils,
	type PointLight,
	type ShaderMaterial,
	Vector4,
} from "three"
import { between, createRandom } from "@/features/low-poly/low-poly"
import { VOLCANO } from "./island-layout"
import { flickerAt, LAVA_BUBBLES, lavaBubbleAt } from "./motion"
import { useMotion } from "./scene-time"
import {
	buildVolcanoFacets,
	CRATER_RADIUS,
	type Facet,
	LAVA_HEIGHT,
} from "./volcano-shape"

export const ROCK_AT_FOOT = new Color("#96593a")
export const ROCK_AT_TOP = new Color("#56291d")

const LAVA_LIGHT = "#ff7a2e"
const LAVA_LIGHT_INTENSITY = 16
// How far down the slopes the lava lights the rock.
const GLOW_REACH = 2.6

function geometryOf(facets: readonly Facet[]) {
	return new BufferGeometry().setAttribute(
		"position",
		new BufferAttribute(
			new Float32Array(
				facets.flatMap((facet) => facet.flatMap(({ x, y, z }) => [x, y, z])),
			),
			3,
		),
	)
}

const heightOf = (facet: Facet) =>
	facet.reduce((sum, { y }) => sum + y, 0) / facet.length

function buildRock() {
	const random = createRandom(27)
	const color = new Color()
	const colors = buildVolcanoFacets().flatMap((facet) => {
		const share = MathUtils.clamp(heightOf(facet) / VOLCANO.topHeight, 0, 1)
		color
			.lerpColors(ROCK_AT_FOOT, ROCK_AT_TOP, share)
			.offsetHSL(0, 0, between(random, -0.025, 0.025))
		return facet.flatMap(() => color.toArray())
	})
	const geometry = geometryOf(buildVolcanoFacets())
	geometry.setAttribute(
		"color",
		new BufferAttribute(new Float32Array(colors), 3),
	)
	geometry.computeVertexNormals()
	return geometry
}

// The light of the lava on the rock. A light inside the crater cannot reach slopes this steep, so
// their orange is laid over the rock, strongest at the rim.
function buildGlow() {
	const facets = buildVolcanoFacets().filter(
		(facet) => heightOf(facet) > VOLCANO.topHeight - GLOW_REACH * 1.5,
	)
	const color = new Color(LAVA_LIGHT)
	const colors = facets.flatMap((facet) =>
		facet.flatMap(({ y }) => {
			const below = (VOLCANO.topHeight - y) / GLOW_REACH
			return [...color.toArray(), 0.5 * Math.max(1 - below, 0) ** 1.5]
		}),
	)
	return geometryOf(facets).setAttribute(
		"color",
		new BufferAttribute(new Float32Array(colors), 4),
	)
}

const LAVA_RINGS = 11
const LAVA_SECTORS = 30

function buildLava() {
	const random = createRandom(45)
	const rings = Array.from({ length: LAVA_RINGS + 1 }, (_, ring) =>
		Array.from({ length: LAVA_SECTORS }, (_, sector) => {
			const isInside = ring > 0 && ring < LAVA_RINGS
			const jitter = isInside ? 0.3 : 0
			const angle =
				((sector + (ring % 2) / 2 + between(random, -jitter, jitter)) /
					LAVA_SECTORS) *
				2 *
				Math.PI
			// A little wider than the crater, so that its edge is hidden in the rock.
			const radius =
				((ring + between(random, -jitter, jitter)) / LAVA_RINGS) *
				CRATER_RADIUS *
				1.08
			return { x: Math.cos(angle) * radius, y: 0, z: Math.sin(angle) * radius }
		}),
	)
	const facets = rings.slice(1).flatMap((outer, ring) => {
		const inner = rings[ring] ?? []
		return outer.flatMap((far, sector): Facet[] => {
			const nextFar = outer[(sector + 1) % LAVA_SECTORS]
			const near = inner[sector]
			const nextNear = inner[(sector + 1) % LAVA_SECTORS]
			if (!(nextFar && near && nextNear)) {
				throw new Error("A ring of the lava has no points.")
			}
			return [
				[near, nextFar, far],
				[near, nextNear, nextFar],
			]
		})
	})
	const centres = facets.flatMap((facet) => {
		const x = facet.reduce((sum, point) => sum + point.x, 0) / 3
		const z = facet.reduce((sum, point) => sum + point.z, 0) / 3
		return [x, z, x, z, x, z]
	})
	return geometryOf(facets).setAttribute(
		"facetCentre",
		new BufferAttribute(new Float32Array(centres), 2),
	)
}

const lavaVertexShader = /* glsl */ `
	// x, z and size of each bubble, then how far it stands out.
	uniform vec4 bubbles[${LAVA_BUBBLES}];
	attribute vec2 facetCentre;
	varying vec3 vWorld;
	flat varying vec2 vCentre;

	void main() {
		vCentre = facetCentre;
		vec3 raised = position;
		for (int i = 0; i < ${LAVA_BUBBLES}; i++) {
			float away = distance(position.xz, bubbles[i].xy) / bubbles[i].z;
			float dome = sqrt(max(1.0 - away * away, 0.0));
			raised.y = max(raised.y, dome * bubbles[i].z * bubbles[i].w * 1.15);
		}
		vec4 world = modelMatrix * vec4(raised, 1.0);
		vWorld = world.xyz;
		gl_Position = projectionMatrix * viewMatrix * world;
	}
`

const lavaFragmentShader = /* glsl */ `
	uniform vec4 bubbles[${LAVA_BUBBLES}];
	uniform float bursts[${LAVA_BUBBLES}];
	uniform float time;
	uniform float glow;
	uniform vec3 crust;
	uniform vec3 molten;
	uniform vec3 hot;
	varying vec3 vWorld;
	flat varying vec2 vCentre;

	void main() {
		// Warmer and cooler patches drift slowly. One flat colour per facet, as everywhere.
		float patches = sin(vCentre.x * 3.1 + time * 0.31) + sin(vCentre.y * 3.7 - time * 0.23)
			+ sin((vCentre.x + vCentre.y) * 2.3 + time * 0.17);
		float heat = 0.55 + patches * 0.13;
		heat -= smoothstep(0.75, 1.05, length(vCentre) / ${CRATER_RADIUS.toFixed(2)}) * 0.35;

		for (int i = 0; i < ${LAVA_BUBBLES}; i++) {
			float away = distance(vCentre, bubbles[i].xy) / bubbles[i].z;
			// The skin of a bubble thins and brightens as it swells.
			heat += (1.0 - smoothstep(0.7, 1.05, away)) * bubbles[i].w * 0.4;
			// Once it has burst, a ring spreads and fades.
			float ring = 1.0 - smoothstep(0.0, 0.35, abs(away - 0.7 - bursts[i] * 0.7));
			heat += ring * step(0.001, bursts[i]) * (1.0 - bursts[i]) * 0.35;
		}

		vec3 color = mix(crust, molten, smoothstep(0.1, 0.55, heat));
		color = mix(color, hot, smoothstep(0.6, 1.05, heat));

		// The facets of a bubble that lean away from the light are darker, or it would look flat.
		vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
		normal *= sign(normal.y);
		color *= 0.86 + 0.16 * dot(normal, normalize(vec3(-0.5, 0.8, 0.35)));

		gl_FragColor = vec4(color * glow, 1.0);
		#include <colorspace_fragment>
	}
`

function Lava({ isLighting }: { isLighting: boolean }) {
	const geometry = useMemo(buildLava, [])
	const material = useRef<ShaderMaterial>(null)
	const uniforms = useMemo(
		() => ({
			bubbles: {
				value: Array.from({ length: LAVA_BUBBLES }, () => new Vector4()),
			},
			bursts: { value: Array.from({ length: LAVA_BUBBLES }, () => 0) },
			time: { value: 0 },
			glow: { value: isLighting ? 1.12 : 1 },
			crust: { value: new Color("#8f2410") },
			molten: { value: new Color("#f2561d") },
			hot: { value: new Color("#ffc542") },
		}),
		[isLighting],
	)
	useMotion((time) => {
		const current = material.current?.uniforms
		if (current?.time && current.bubbles && current.bursts) {
			current.time.value = time
			for (let index = 0; index < LAVA_BUBBLES; index += 1) {
				const { x, z, size, swell, burst } = lavaBubbleAt(index, time)
				current.bubbles.value[index].set(
					x * CRATER_RADIUS,
					z * CRATER_RADIUS,
					size * CRATER_RADIUS,
					swell,
				)
				current.bursts.value[index] = burst
			}
		}
	})
	return (
		<mesh
			geometry={geometry}
			position-y={LAVA_HEIGHT}
			// The bubbles rise in the shader, above what three.js knows of the shape.
			frustumCulled={false}
		>
			<shaderMaterial
				ref={material}
				vertexShader={lavaVertexShader}
				fragmentShader={lavaFragmentShader}
				uniforms={uniforms}
			/>
		</mesh>
	)
}

// What the lava lights around it. No shadow, as for the campfire: a second one would cost six more
// drawings of the island.
function LavaLight() {
	const glow = useMemo(buildGlow, [])
	const light = useRef<PointLight>(null)
	useMotion((time) => {
		if (light.current) {
			light.current.intensity = LAVA_LIGHT_INTENSITY * flickerAt(time * 0.4)
		}
	})
	return (
		<>
			<mesh geometry={glow}>
				<meshBasicMaterial
					vertexColors
					transparent
					blending={AdditiveBlending}
					depthWrite={false}
					polygonOffset
					polygonOffsetFactor={-1}
					polygonOffsetUnits={-1}
				/>
			</mesh>
			<pointLight
				ref={light}
				position-y={VOLCANO.topHeight + 1.6}
				color={LAVA_LIGHT}
				intensity={LAVA_LIGHT_INTENSITY}
				distance={9}
			/>
		</>
	)
}

export function Volcano({ isLavaLighting }: { isLavaLighting: boolean }) {
	const rock = useMemo(buildRock, [])
	return (
		<group position={[VOLCANO.x, 0, VOLCANO.z]}>
			<mesh geometry={rock} castShadow receiveShadow>
				<meshLambertMaterial vertexColors flatShading />
			</mesh>
			<Lava isLighting={isLavaLighting} />
			{isLavaLighting && <LavaLight />}
		</group>
	)
}

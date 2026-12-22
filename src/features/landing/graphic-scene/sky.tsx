import { useMemo } from "react"
import {
	BackSide,
	BufferAttribute,
	BufferGeometry,
	Color,
	IcosahedronGeometry,
	MathUtils,
	Object3D,
} from "three"
import { assemble, between, createRandom, paint, place } from "./low-poly"
import type { ThemeSettings } from "./theme-settings"

const SKY_RADIUS = 450
const STAR_DISTANCE = 430
const CLOUD_DISTANCE = 190
const CLOUDS = 9
const STARS = 800

const vertexShader = /* glsl */ `
	varying vec3 vDirection;

	void main() {
		vDirection = position;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`

const fragmentShader = /* glsl */ `
	uniform vec3 top;
	uniform vec3 horizon;
	varying vec3 vDirection;

	void main() {
		vec3 direction = normalize(vDirection);
		vec3 color = mix(horizon, top, smoothstep(0.0, 0.3, direction.y));
		gl_FragColor = vec4(color, 1.0);
		#include <colorspace_fragment>
	}
`

// Clouds carry their own shading, pale on top and tinted below: the light of the island, warmed by
// its sand, would turn them brown.
function shadeCloud(clouds: BufferGeometry, top: string, shade: string) {
	const normals = clouds.getAttribute("normal")
	const colors = clouds.getAttribute("color")
	const color = new Color()
	const topColor = new Color(top)
	const shadeColor = new Color(shade)
	for (let vertex = 0; vertex < normals.count; vertex += 1) {
		const facingUp = MathUtils.clamp(normals.getY(vertex) * 0.7 + 0.6, 0, 1)
		color.lerpColors(shadeColor, topColor, facingUp)
		colors.setXYZ(vertex, color.r, color.g, color.b)
	}
	return clouds
}

function buildClouds() {
	const random = createRandom(29)
	const helper = new Object3D()
	return assemble(
		Array.from({ length: CLOUDS }, (_, cloud) => {
			const angle = ((cloud + between(random, 0.1, 0.9)) / CLOUDS) * 2 * Math.PI
			const height = between(random, 13, 40)
			const size = between(random, 4.5, 8)
			const puffs = 5
			return Array.from({ length: puffs }, (_, puff) => {
				const offset = puff - (puffs - 1) / 2
				const radius = size * (1 - Math.abs(offset) * 0.24)
				return paint(
					place(
						new IcosahedronGeometry(radius, 2),
						(object) => {
							const turn = angle + (offset * size * 0.95) / CLOUD_DISTANCE
							object.position.set(
								Math.cos(turn) * CLOUD_DISTANCE,
								height + radius * 0.3,
								Math.sin(turn) * CLOUD_DISTANCE,
							)
							object.scale.y = 0.62
						},
						helper,
					),
					"#ffffff",
					{ random },
				)
			})
		}).flat(),
	)
}

// Closer together near the horizon: the starting view shows only the lowest 4 degrees of the sky.
function buildStars() {
	const random = createRandom(83)
	const positions = Array.from({ length: STARS }, () => {
		const angle = random() * 2 * Math.PI
		const isLow = random() < 0.4
		const height = isLow
			? between(random, 0.012, 0.12)
			: between(random, 0.12, 1)
		const across = Math.sqrt(1 - height ** 2)
		return [Math.cos(angle) * across, height, Math.sin(angle) * across]
	}).flat()
	return new BufferGeometry()
		.setAttribute(
			"position",
			new BufferAttribute(new Float32Array(positions), 3),
		)
		.scale(STAR_DISTANCE, STAR_DISTANCE, STAR_DISTANCE)
}

function Stars() {
	const geometry = useMemo(buildStars, [])
	return (
		<points geometry={geometry}>
			<pointsMaterial color="#eef3ff" size={2.4} sizeAttenuation={false} />
		</points>
	)
}

export function Sky({ settings }: { settings: ThemeSettings }) {
	const uniforms = useMemo(
		() => ({
			top: { value: new Color(settings.sky.top) },
			horizon: { value: new Color(settings.sky.horizon) },
		}),
		[settings],
	)
	const clouds = useMemo(
		() =>
			shadeCloud(buildClouds(), settings.sky.cloud, settings.sky.cloudShade),
		[settings],
	)
	return (
		<>
			<mesh>
				<sphereGeometry args={[SKY_RADIUS, 32, 16]} />
				<shaderMaterial
					vertexShader={vertexShader}
					fragmentShader={fragmentShader}
					uniforms={uniforms}
					side={BackSide}
				/>
			</mesh>
			{settings.sky.hasStars && <Stars />}
			<mesh geometry={clouds}>
				<meshBasicMaterial vertexColors />
			</mesh>
		</>
	)
}

import { useMemo } from "react"
import {
	BackSide,
	BufferAttribute,
	BufferGeometry,
	Color,
	IcosahedronGeometry,
	MathUtils,
	Object3D,
	Vector3,
} from "three"
import { type Direction, skyDirection } from "../starting-view"
import type { Sky as ResolvedSky } from "../theme/resolve-sky"
import { assemble, between, createRandom, paint, place } from "./low-poly"
import type { ThemeSettings } from "./theme-settings"

const SKY_RADIUS = 450
const STAR_DISTANCE = 430
const CLOUD_DISTANCE = 190
const CLOUDS = 9
const STARS = 800
// Seen from the island, in radians: about 4.5 and 2.8 times the real ones, so that they read as
// cartoon. With its centre 1.5° below the horizon at Dusk, the sun shows a sliver of about 1°.
const SUN_RADIUS = 0.044
const MOON_RADIUS = 0.024
// No star in front of the moon, which has a fixed spot (D10). The stars are 430 away from the
// centre of the island, and the camera about 20: they shift by up to 3° as the view turns.
const STARLESS_AROUND_MOON = 0.09
const NIGHT_MOON_DIRECTION = skyDirection("Night", {
	kind: "moon",
	phase: 0.5,
	litSide: "right",
})

const vertexShader = /* glsl */ `
	varying vec3 vDirection;
	varying vec3 vWorld;

	void main() {
		vDirection = position;
		vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`

// The sun and the moon are drawn where they are seen from the camera, not from the centre of the
// sky: the camera stands about 20 away from it, which would shift them by a few degrees.
const fragmentShader = /* glsl */ `
	uniform vec3 top;
	uniform vec3 horizon;
	uniform vec3 disc;
	uniform vec3 discShade;
	uniform vec3 sunDirection;
	uniform float sunShown;
	uniform vec3 moonDirection;
	uniform float moonShown;
	// cos(2π × phase): 1 at the new moon, 0 at a half moon, -1 at the full moon.
	uniform float moonShape;
	// 1 when lit on the right, -1 on the left.
	uniform float moonSide;
	varying vec3 vDirection;
	varying vec3 vWorld;

	const float SUN_RADIUS = ${SUN_RADIUS};
	const float MOON_RADIUS = ${MOON_RADIUS};

	void main() {
		vec3 direction = normalize(vDirection);
		vec3 color = mix(horizon, top, smoothstep(0.0, 0.3, direction.y));
		vec3 seen = normalize(vWorld - cameraPosition);

		float fromSun = acos(clamp(dot(seen, sunDirection), -1.0, 1.0));
		color = mix(color, disc, sunShown * 0.45 * exp(-fromSun / (SUN_RADIUS * 2.5)));
		color = mix(color, disc, sunShown * (1.0 - smoothstep(SUN_RADIUS * 0.96, SUN_RADIUS, fromSun)));

		// Across the moon, in moon radii: x to the right, y up, as seen when facing it.
		vec3 right = normalize(cross(moonDirection, vec3(0.0, 1.0, 0.0)));
		vec3 up = cross(right, moonDirection);
		vec2 across = vec2(dot(seen, right), dot(seen, up)) / MOON_RADIUS;
		float isFacing = step(0.0, dot(seen, moonDirection));
		// The light and dark parts meet on half an ellipse, whose width follows the phase.
		float terminator = moonShape * sqrt(max(1.0 - across.y * across.y, 0.0));
		float isLit = smoothstep(terminator - 0.05, terminator + 0.05, moonSide * across.x);
		float fromMoon = length(across);
		color = mix(color, disc, moonShown * isFacing * 0.18 * exp(-fromMoon / 2.0));
		float inside = moonShown * isFacing * (1.0 - smoothstep(0.94, 1.0, fromMoon));
		color = mix(color, mix(discShade, disc, isLit), inside);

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
	const [moonX, moonY, moonZ] = NIGHT_MOON_DIRECTION
	const positions = Array.from({ length: STARS }, () => {
		const angle = random() * 2 * Math.PI
		const isLow = random() < 0.4
		const height = isLow
			? between(random, 0.012, 0.12)
			: between(random, 0.12, 1)
		const across = Math.sqrt(1 - height ** 2)
		return [Math.cos(angle) * across, height, Math.sin(angle) * across]
	})
		.filter(
			([x = 0, y = 0, z = 0]) =>
				Math.acos(x * moonX + y * moonY + z * moonZ) > STARLESS_AROUND_MOON,
		)
		.flat()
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

export function Sky({
	settings,
	sky,
	direction,
}: {
	settings: ThemeSettings
	// What the sky holds, and where: the sun, or the moon at Night (plan 002, D10, D11).
	sky: ResolvedSky
	direction: Direction
}) {
	const uniforms = useMemo(() => {
		const body = new Vector3(...direction).normalize()
		const isMoon = sky.kind === "moon"
		return {
			top: { value: new Color(settings.sky.top) },
			horizon: { value: new Color(settings.sky.horizon) },
			disc: { value: new Color(settings.sky.disc) },
			discShade: { value: new Color(settings.sky.discShade) },
			sunDirection: { value: body },
			sunShown: { value: isMoon ? 0 : 1 },
			moonDirection: { value: body },
			moonShown: { value: isMoon ? 1 : 0 },
			moonShape: {
				value: isMoon ? Math.cos(2 * Math.PI * sky.phase) : 1,
			},
			moonSide: { value: isMoon && sky.litSide === "left" ? -1 : 1 },
		}
	}, [settings, sky, direction])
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

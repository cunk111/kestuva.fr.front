import { useMemo, useRef } from "react"
import {
	BackSide,
	BufferAttribute,
	BufferGeometry,
	Color,
	IcosahedronGeometry,
	MathUtils,
	type Mesh,
	Object3D,
	Vector3,
} from "three"
import {
	assemble,
	between,
	createRandom,
	paint,
	place,
} from "@/features/low-poly/low-poly"
import type { Sky as ResolvedSky } from "@/features/theme/resolve-sky"
import { type Cloud, cloudAt } from "../cloud-place"
import { type Direction, skyDirection } from "../starting-view"
import { useMotion } from "./scene-time"
import type { ThemeSettings } from "./theme-settings"

const SKY_RADIUS = 450
const STAR_DISTANCE = 430
const CLOUD_DISTANCE = 190
const PUFFS = 5
// For a cloud whose middle puff has a radius of 1: from the middle of one puff to the next, how much
// smaller each puff is than its neighbour, and how far the cloud then reaches on each side.
const PUFF_SPACING = 0.95
const PUFF_SHRINK = 0.24
const CLOUD_HALF_WIDTH = 2 * PUFF_SPACING + 1 - 2 * PUFF_SHRINK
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

// The cloud carries its own shading, pale on top and tinted below: the light of the island, warmed by
// its sand, would turn them brown.
function shadeCloud(cloud: BufferGeometry, top: string, shade: string) {
	const normals = cloud.getAttribute("normal")
	const colors = cloud.getAttribute("color")
	const color = new Color()
	const topColor = new Color(top)
	const shadeColor = new Color(shade)
	for (let vertex = 0; vertex < normals.count; vertex += 1) {
		const facingUp = MathUtils.clamp(normals.getY(vertex) * 0.7 + 0.6, 0, 1)
		color.lerpColors(shadeColor, topColor, facingUp)
		colors.setXYZ(vertex, color.r, color.g, color.b)
	}
	return cloud
}

// Five puffs side by side, around their middle.
function buildCloud(width: number) {
	const random = createRandom(29)
	const helper = new Object3D()
	const halfWidth = CLOUD_DISTANCE * Math.tan(MathUtils.degToRad(width / 2))
	const size = halfWidth / CLOUD_HALF_WIDTH
	return assemble(
		Array.from({ length: PUFFS }, (_, puff) => {
			const offset = puff - (PUFFS - 1) / 2
			const radius = size * (1 - Math.abs(offset) * PUFF_SHRINK)
			return paint(
				place(
					new IcosahedronGeometry(radius, 2),
					(object) => {
						// The small puffs at the ends sit a little lower than the one in the middle.
						object.position.set(
							offset * size * PUFF_SPACING,
							(radius - size) * 0.3,
							0,
						)
						object.scale.y = 0.62
					},
					helper,
				),
				"#ffffff",
				{ random },
			)
		}),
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

function OneCloud({
	settings,
	cloud,
}: {
	settings: ThemeSettings
	cloud: Cloud
}) {
	const mesh = useRef<Mesh>(null)
	const { width } = cloud
	const geometry = useMemo(
		() =>
			shadeCloud(
				buildCloud(width),
				settings.sky.cloud,
				settings.sky.cloudShade,
			),
		[settings, width],
	)
	// Like the sun and the moon, the cloud follows the camera, so it is seen in the same direction
	// from every side of the island. At a fixed place it would shift by more than 10° against them
	// as the view turns, and could cover them (AC4.3). TurningCamera has already moved the camera:
	// it comes first in the scene.
	useMotion((time, { camera }) => {
		const [x, y, z] = cloudAt(cloud, time)
		mesh.current?.position
			.set(x, y, z)
			.multiplyScalar(CLOUD_DISTANCE)
			.add(camera.position)
		// Its flat side towards the camera.
		mesh.current?.rotation.set(0, Math.atan2(-x, -z), 0)
	})
	return (
		<mesh ref={mesh} geometry={geometry}>
			<meshBasicMaterial vertexColors />
		</mesh>
	)
}

export function Sky({
	settings,
	sky,
	direction,
	cloud,
}: {
	settings: ThemeSettings
	// What the sky holds, and where: the sun, or the moon at Night (plan 002, D10, D11).
	sky: ResolvedSky
	direction: Direction
	cloud: Cloud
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
			<OneCloud settings={settings} cloud={cloud} />
		</>
	)
}

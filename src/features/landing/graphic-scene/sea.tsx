import { useMemo, useRef } from "react"
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	type ShaderMaterial,
	Vector3,
} from "three"
import { type Direction, turnToStartingView } from "../starting-view"
import { outlineRadius } from "./island-layout"
import { useMotion } from "./scene-time"
import { buildSeaFacets } from "./sea-facets"
import { aheadOfWaves } from "./sea-waves"
import type { ThemeSettings } from "./theme-settings"

// The shader needs the outline of the island for the foam and the shallow water. It receives the
// radius in this many directions and interpolates between them.
const OUTLINE_SAMPLES = 64

const vertexShader = /* glsl */ `
	uniform float time;
	uniform float waveHeight;
	attribute vec3 facetCentre;
	attribute float ahead;
	varying vec3 vPosition;
	flat varying vec3 vFacetCentre;

	void main() {
		vFacetCentre = (modelMatrix * vec4(facetCentre, 1.0)).xyz;
		// Each point goes up and down between its height and the opposite. The water along the shore
		// has no height, so it stays flat. What floats follows the same waves: see sea-waves.ts.
		float swell = cos(time * 0.8 + dot(position.xz, vec2(0.35, 0.55)) + ahead);
		vec4 world = modelMatrix * vec4(position.x, position.y * swell * waveHeight, position.z, 1.0);
		vPosition = world.xyz;
		gl_Position = projectionMatrix * viewMatrix * world;
	}
`

const fragmentShader = /* glsl */ `
	uniform float outline[${OUTLINE_SAMPLES}];
	uniform vec3 shallow;
	uniform vec3 middle;
	uniform vec3 deep;
	uniform vec3 foam;
	uniform vec3 far;
	uniform vec3 glintColor;
	uniform vec3 glintDirection;
	uniform float glintWidth;
	uniform float contrast;
	uniform float glitter;
	uniform float time;
	varying vec3 vPosition;
	flat varying vec3 vFacetCentre;

	const float TURN = 6.28318530718;

	float outlineRadius(vec2 p) {
		float place = fract(atan(p.y, p.x) / TURN) * float(${OUTLINE_SAMPLES});
		int index = int(place);
		return mix(
			outline[index % ${OUTLINE_SAMPLES}],
			outline[(index + 1) % ${OUTLINE_SAMPLES}],
			fract(place)
		);
	}

	float hash(vec2 p) {
		vec3 q = fract(vec3(p.xyx) * 0.1031);
		q += dot(q, q.yzx + 33.33);
		return fract((q.x + q.y) * q.z);
	}

	float noise(vec2 p) {
		vec2 cell = floor(p);
		vec2 f = fract(p);
		vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
		return mix(
			mix(hash(cell), hash(cell + vec2(1.0, 0.0)), u.x),
			mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), u.x),
			u.y
		);
	}

	void main() {
		// Everything but the foam depends on the facet, not on the pixel: one flat colour each.
		vec2 centre = vFacetCentre.xz;
		vec3 toCamera = cameraPosition - vFacetCentre;
		float viewDistance = length(toCamera);
		vec3 view = toCamera / viewDistance;
		float fromShore = length(centre) - outlineRadius(centre);

		// Measured from the drawn surface, so it stays right when the waves move.
		vec3 normal = normalize(cross(dFdx(vPosition), dFdy(vPosition)));
		normal *= sign(normal.y);

		vec3 color = mix(deep, middle, exp(-max(fromShore - 1.5, 0.0) / 14.0));
		color = mix(color, shallow, exp(-max(fromShore, 0.0) / 2.6));

		// Facets turned towards the light are brighter than flat water, the others darker.
		float light = dot(normal, glintDirection) / glintDirection.y - 1.0;
		color *= 1.0 + clamp(light * contrast / (1.0 + viewDistance * 0.006), -0.32, 0.4);
		color *= 0.97 + 0.06 * hash(centre * 7.0);

		float fresnel = pow(1.0 - max(dot(normal, view), 0.0), 4.0);
		color = mix(color, far, clamp(fresnel * 0.75, 0.0, 1.0));

		// The sun's trail: the facets that send its light to the viewer.
		float glint = max(dot(normal, normalize(view + glintDirection)), 0.0);
		color = mix(color, glintColor, smoothstep(1.0 - glintWidth, 1.0, glint) * 0.85);

		// Glitter: around the trail, one facet in two catches the light now and then, for about
		// a second, and at most once every six seconds. It brightens and fades smoothly, and
		// facets do it at different times, so the sea never flashes (WCAG 2.3.1).
		float speed = 0.5 + 0.5 * hash(centre * 5.3);
		float pulse = pow(max(sin(time * speed + hash(centre * 3.7) * TURN), 0.0), 12.0);
		float nearTrail = smoothstep(1.0 - glintWidth * 8.0, 1.0, glint);
		float catchesLight = step(0.5, hash(centre * 9.1));
		color = mix(color, glintColor, glitter * pulse * nearTrail * catchesLight);

		// Two lines of foam follow the shore, and water covers the wet sand where they start.
		vec2 p = vPosition.xz;
		float wobble = (noise(p * 1.6) - 0.5) * 0.26;
		float line = length(p) - outlineRadius(p) + wobble;
		float nearLine = smoothstep(0.08, 0.15, line) * (1.0 - smoothstep(0.27, 0.36, line));
		float farLine = smoothstep(0.62, 0.68, line) * (1.0 - smoothstep(0.72, 0.79, line));
		farLine *= smoothstep(0.38, 0.6, noise(p * 0.9 + 7.0));
		color = mix(color, foam, clamp(nearLine * 0.85 + farLine * 0.5, 0.0, 1.0));

		color = mix(color, far, smoothstep(60.0, 330.0, viewDistance));
		gl_FragColor = vec4(color, 1.0);
		#include <colorspace_fragment>
	}
`

function buildSeaGeometry() {
	const facets = buildSeaFacets()
	const positions = facets.flatMap((facet) =>
		facet.flatMap(({ x, y, z }) => [x, y, z]),
	)
	const centres = facets.flatMap(([a, b, c]) => {
		const centre = [
			(a.x + b.x + c.x) / 3,
			(a.y + b.y + c.y) / 3,
			(a.z + b.z + c.z) / 3,
		]
		return [...centre, ...centre, ...centre]
	})
	return new BufferGeometry()
		.setAttribute(
			"position",
			new BufferAttribute(new Float32Array(positions), 3),
		)
		.setAttribute(
			"facetCentre",
			new BufferAttribute(new Float32Array(centres), 3),
		)
		.setAttribute(
			"ahead",
			new BufferAttribute(new Float32Array(facets.flat().map(aheadOfWaves)), 1),
		)
}

// Where the glint comes from. At Dusk and Night, from the direction of the sun or the moon, at the
// height of the settings: the real one is too low to send its light into the starting view.
function glintDirection(
	sea: ThemeSettings["sea"],
	startingAngle: number,
	body: Direction,
) {
	const designed = new Vector3(...sea.glintDirection).normalize()
	if (!sea.glintFollowsSky) {
		return new Vector3(
			...turnToStartingView(sea.glintDirection, startingAngle),
		).normalize()
	}
	const [x, , z] = body
	const across = Math.sqrt(1 - designed.y ** 2) / Math.hypot(x, z)
	return new Vector3(x * across, designed.y, z * across)
}

export function Sea({
	settings,
	startingAngle,
	body,
}: {
	settings: ThemeSettings
	startingAngle: number
	// Where the sun or the moon is.
	body: Direction
}) {
	const uniforms = useMemo(
		() => ({
			time: { value: 0 },
			outline: {
				value: Array.from({ length: OUTLINE_SAMPLES }, (_, index) =>
					outlineRadius((index / OUTLINE_SAMPLES) * 2 * Math.PI),
				),
			},
			shallow: { value: new Color(settings.sea.shallow) },
			middle: { value: new Color(settings.sea.middle) },
			deep: { value: new Color(settings.sea.deep) },
			foam: { value: new Color(settings.sea.foam) },
			far: { value: new Color(settings.sea.far) },
			glintColor: { value: new Color(settings.sea.glint) },
			glintDirection: {
				value: glintDirection(settings.sea, startingAngle, body),
			},
			glintWidth: { value: settings.sea.glintWidth },
			contrast: { value: settings.sea.contrast },
			waveHeight: { value: settings.sea.waveHeight },
			glitter: { value: settings.sea.glitter },
		}),
		[settings, startingAngle, body],
	)
	const geometry = useMemo(buildSeaGeometry, [])
	const material = useRef<ShaderMaterial>(null)
	useMotion((time) => {
		const uniform = material.current?.uniforms.time
		if (uniform) {
			uniform.value = time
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

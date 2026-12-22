import { useMemo } from "react"
import { Color, Vector3 } from "three"
import { outlineRadius } from "./island-layout"
import type { ThemeSettings } from "./theme-settings"

const SEA_RADIUS = 420
// The shader needs the outline of the island for the foam and the shallow water. It receives the
// radius in this many directions and interpolates between them.
const OUTLINE_SAMPLES = 64

const vertexShader = /* glsl */ `
	varying vec3 vPosition;

	void main() {
		vec4 world = modelMatrix * vec4(position, 1.0);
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
	uniform vec3 horizon;
	uniform vec3 glintColor;
	uniform vec3 glintDirection;
	varying vec3 vPosition;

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

	// Long, low waves crossed by shorter ones.
	float waves(vec2 p) {
		vec2 q = mat2(0.86, -0.5, 0.5, 0.86) * p;
		return noise(q * vec2(0.35, 0.75)) * 0.62
			+ noise(p * vec2(0.8, 1.7) + 17.0) * 0.27
			+ noise(q * vec2(2.1, 3.6) + 41.0) * 0.11;
	}

	void main() {
		vec2 p = vPosition.xz;
		vec3 toCamera = cameraPosition - vPosition;
		float viewDistance = length(toCamera);
		vec3 view = toCamera / viewDistance;
		float fromShore = length(p) - outlineRadius(p);

		// Far waves are smaller than a pixel: flattening them avoids a flickering horizon.
		float relief = 0.5 / (1.0 + viewDistance * 0.018);
		float step = 0.06 + viewDistance * 0.0015;
		float height = waves(p);
		vec3 normal = normalize(vec3(
			(height - waves(p + vec2(step, 0.0))) / step * relief,
			1.0,
			(height - waves(p + vec2(0.0, step))) / step * relief
		));

		vec3 color = mix(deep, middle, exp(-max(fromShore - 1.5, 0.0) / 14.0));
		color = mix(color, shallow, exp(-max(fromShore, 0.0) / 2.6));
		color *= 0.93 + 0.16 * height;

		float fresnel = pow(1.0 - max(dot(normal, view), 0.0), 4.0);
		color = mix(color, horizon, clamp(fresnel * 0.75, 0.0, 1.0));

		// The sun's trail: bright patches with soft but clear edges, for the cartoon look.
		float glint = max(dot(normal, normalize(view + glintDirection)), 0.0);
		color = mix(color, glintColor, smoothstep(0.985, 0.997, glint) * 0.92);

		// Two lines of foam follow the shore, and water covers the wet sand where they start.
		float wobble = (noise(p * 1.6) - 0.5) * 0.26;
		float line = fromShore + wobble;
		float nearLine = smoothstep(0.08, 0.15, line) * (1.0 - smoothstep(0.27, 0.36, line));
		float farLine = smoothstep(0.62, 0.68, line) * (1.0 - smoothstep(0.72, 0.79, line));
		farLine *= smoothstep(0.38, 0.6, noise(p * 0.9 + 7.0));
		color = mix(color, foam, clamp(nearLine * 0.85 + farLine * 0.5, 0.0, 1.0));

		color = mix(color, horizon, smoothstep(60.0, 330.0, viewDistance));
		gl_FragColor = vec4(color, 1.0);
		#include <colorspace_fragment>
	}
`

export function Sea({ settings }: { settings: ThemeSettings }) {
	const uniforms = useMemo(
		() => ({
			outline: {
				value: Array.from({ length: OUTLINE_SAMPLES }, (_, index) =>
					outlineRadius((index / OUTLINE_SAMPLES) * 2 * Math.PI),
				),
			},
			shallow: { value: new Color(settings.sea.shallow) },
			middle: { value: new Color(settings.sea.middle) },
			deep: { value: new Color(settings.sea.deep) },
			foam: { value: new Color(settings.sea.foam) },
			horizon: { value: new Color(settings.sky.horizon) },
			glintColor: { value: new Color(settings.sea.glint) },
			glintDirection: {
				value: new Vector3(...settings.sea.glintDirection).normalize(),
			},
		}),
		[settings],
	)
	return (
		<mesh rotation-x={-Math.PI / 2}>
			<circleGeometry args={[SEA_RADIUS, 64]} />
			<shaderMaterial
				vertexShader={vertexShader}
				fragmentShader={fragmentShader}
				uniforms={uniforms}
			/>
		</mesh>
	)
}

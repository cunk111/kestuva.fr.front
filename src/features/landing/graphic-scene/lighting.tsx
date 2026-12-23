import { Vector3 } from "three"
import type { Direction } from "../starting-view"
import { ISLAND_RADIUS } from "./island-layout"
import type { ThemeSettings } from "./theme-settings"

const SUN_DISTANCE = ISLAND_RADIUS * 4
const SHADOW_REACH = ISLAND_RADIUS * 1.5
const SHADOW_MAP_SIZE = 2048

export function Lighting({
	settings,
	direction,
}: {
	settings: ThemeSettings
	// Where the light comes from: the sun, or the moon, never lower than 15° (plan 002, D3).
	direction: Direction
}) {
	const { sun, ambient } = settings
	const position = new Vector3(...direction).setLength(SUN_DISTANCE)
	return (
		<>
			<hemisphereLight
				args={[ambient.sky, ambient.ground, ambient.intensity]}
			/>
			<directionalLight
				position={position}
				color={sun.color}
				intensity={sun.intensity}
				castShadow
				shadow-mapSize={[SHADOW_MAP_SIZE, SHADOW_MAP_SIZE]}
				shadow-radius={3}
				shadow-normalBias={0.03}
			>
				<orthographicCamera
					attach="shadow-camera"
					args={[
						-SHADOW_REACH,
						SHADOW_REACH,
						SHADOW_REACH,
						-SHADOW_REACH,
						1,
						SUN_DISTANCE * 2,
					]}
				/>
			</directionalLight>
		</>
	)
}

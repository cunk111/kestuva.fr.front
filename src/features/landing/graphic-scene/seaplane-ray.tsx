import { useRef } from "react"
import type { Mesh } from "three"
import type { FlightCircle } from "../quote/quote-settings"
import { seaplaneAt } from "./motion"
import { useThemeMotion } from "./scene-time"

// From the seaplane straight down to the sea, to see how far it flies: only the panel of settings
// shows it (plan 005, D5).
export function SeaplaneRay({ dayCircle }: { dayCircle: FlightCircle }) {
	const ray = useRef<Mesh>(null)
	useThemeMotion((theme, time, viewAngle) => {
		if (!ray.current) {
			return
		}
		const { x, y, z } = seaplaneAt(theme, time, viewAngle, dayCircle)
		ray.current.position.set(x, y / 2, z)
		ray.current.scale.y = y
		// Moored, the seaplane is on the sea.
		ray.current.visible = y > 0
	})
	return (
		<mesh ref={ray}>
			<cylinderGeometry args={[0.04, 0.04, 1, 6]} />
			<meshBasicMaterial color="#ff0000" />
		</mesh>
	)
}

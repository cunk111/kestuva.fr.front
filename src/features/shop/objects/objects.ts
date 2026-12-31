import type { BufferGeometry } from "three"
import type { ObjectId } from "./object-ids"
import { buildSpareHook } from "./spare-hook"

const BUILDERS: Readonly<Record<ObjectId, () => BufferGeometry>> = {
	"spare-hook": buildSpareHook,
}

// Whatever its size, an object ends up in a ball of radius 1 around the point it turns on: the camera then
// shows all of it at every moment of the turn.
export function buildObject(id: ObjectId): BufferGeometry {
	const geometry = BUILDERS[id]().center()
	const position = geometry.getAttribute("position")
	let farthest = 0
	for (let corner = 0; corner < position.count; corner += 1) {
		farthest = Math.max(
			farthest,
			Math.hypot(
				position.getX(corner),
				position.getY(corner),
				position.getZ(corner),
			),
		)
	}
	const scale = 1 / farthest
	return geometry.scale(scale, scale, scale)
}

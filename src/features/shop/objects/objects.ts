import { BufferGeometry } from "three"
import type { ObjectId } from "./object-ids"

export function buildObject(_id: ObjectId): BufferGeometry {
	return new BufferGeometry()
}

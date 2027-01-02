import { BufferGeometry, Float32BufferAttribute } from "three"

export function buildDeadLeaf() {
	return new BufferGeometry().setAttribute(
		"position",
		new Float32BufferAttribute([], 3),
	)
}

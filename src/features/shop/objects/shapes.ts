import {
	BufferGeometry,
	CatmullRomCurve3,
	ExtrudeGeometry,
	Float32BufferAttribute,
	LatheGeometry,
	Shape,
	TubeGeometry,
	Vector2,
	Vector3,
} from "three"

export type Point = readonly [x: number, y: number]
export type Point3 = readonly [x: number, y: number, z: number]

// A shape turned around the y axis, from its outline: the distance to the axis, then the height.
export function turned(outline: readonly Point[], sides: number) {
	return new LatheGeometry(
		outline.map(([x, y]) => new Vector2(x, y)),
		sides,
	)
}

// A flat shape cut out of a plate that lies between z = 0 and its thickness.
export function cutOut(outline: readonly Point[], thickness: number) {
	const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)))
	return new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
}

export function rope(
	points: readonly Point3[],
	radius: number,
	{ lengths, closed = false }: { lengths: number; closed?: boolean },
) {
	const curve = new CatmullRomCurve3(
		points.map(([x, y, z]) => new Vector3(x, y, z)),
		closed,
	)
	return new TubeGeometry(curve, lengths, radius, 5, closed)
}

export function fromTriangles(corners: readonly Point3[]) {
	return new BufferGeometry().setAttribute(
		"position",
		new Float32BufferAttribute(corners.flat(), 3),
	)
}

// The two triangles between four corners, given in their order around the edge.
export function quad(a: Point3, b: Point3, c: Point3, d: Point3) {
	return [a, b, c, a, c, d]
}

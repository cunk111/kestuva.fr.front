import {
	BoxGeometry,
	type BufferGeometry,
	CircleGeometry,
	ConeGeometry,
	IcosahedronGeometry,
	Quaternion,
	Vector3,
} from "three"
import {
	assemble,
	between,
	createRandom,
	paint,
	type Random,
} from "@/features/low-poly/low-poly"

// Lighter than coal: it also runs over the dark pages of Dusk and Night.
const COAL = "#4a4557"
const AMBER = "#ffc45c"
const PUPIL = "#1a1720"

const SPIKES = 9
const UP = new Vector3(0, 1, 0)

// A ball pushed in and out at random. The corners that meet move together, so that it stays closed.
function lump(random: Random) {
	const ball = new IcosahedronGeometry(1, 1)
	const position = ball.getAttribute("position")
	const corner = new Vector3()
	const pushes = new Map<string, number>()
	for (let index = 0; index < position.count; index += 1) {
		corner.fromBufferAttribute(position, index)
		const place = corner
			.toArray()
			.map((value) => Math.round(value * 100))
			.join()
		const push = pushes.get(place) ?? between(random, 0.8, 1.22)
		pushes.set(place, push)
		corner.multiplyScalar(push)
		position.setXYZ(index, corner.x, corner.y, corner.z)
	}
	return ball
}

function spike(random: Random) {
	// Never in front of the eyes.
	const direction = new Vector3(
		between(random, -1, 1),
		between(random, -1, 1),
		between(random, -1, 0.35),
	).normalize()
	return new ConeGeometry(0.17, 0.62, 4)
		.applyQuaternion(new Quaternion().setFromUnitVectors(UP, direction))
		.translate(direction.x * 1.02, direction.y * 1.02, direction.z * 1.02)
}

const foot = (side: number) =>
	new BoxGeometry(0.2, 0.4, 0.2).translate(side * 0.38, -1.05, 0.1)

// A spiky lump of coal with short feet, which looks towards z. Its radius is about 1.
export function buildSootBody() {
	const random = createRandom(67)
	const coal = (part: BufferGeometry) =>
		paint(part, COAL, { random, face: 0.025 })
	return assemble([
		coal(lump(random)),
		...Array.from({ length: SPIKES }, () => coal(spike(random))),
		coal(foot(-1)),
		coal(foot(1)),
	])
}

// Apart from the body, and around their own middle: they blink.
export function buildSootEyes() {
	const random = createRandom(71)
	return assemble(
		[-1, 1].flatMap((side) => [
			paint(new CircleGeometry(0.25, 6).translate(side * 0.33, 0, 0), AMBER, {
				random,
			}),
			paint(
				new CircleGeometry(0.1, 5).translate(side * 0.33 + 0.03, -0.02, 0.02),
				PUPIL,
				{ random },
			),
		]),
	)
}

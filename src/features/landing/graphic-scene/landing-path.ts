import { MOORING, type Place } from "./island-layout"

// The way of the seaplane at Dusk (plan 004, D1), as a chain of arcs and one straight line, each
// starting in the direction in which the one before ends: from the back of the view, around the
// island on the open sea, until it lies beside the end of the dock.

const TURN = 2 * Math.PI

type Pose = Place & { heading: number }

// "curve" is how much the heading grows per unit of distance: 0 for a straight line.
type Piece = { start: Pose; curve: number; length: number }

// A curve so slight that the division below would lose all its precision.
const STRAIGHT = 1e-6

function follow({ x, z, heading }: Pose, curve: number, distance: number) {
	const end = heading + curve * distance
	return Math.abs(curve) < STRAIGHT
		? {
				x: x + Math.sin(heading) * distance,
				z: z + Math.cos(heading) * distance,
				heading,
			}
		: {
				x: x + (Math.cos(heading) - Math.cos(end)) / curve,
				z: z + (Math.sin(end) - Math.sin(heading)) / curve,
				heading: end,
			}
}

function pieceBefore(end: Pose, curve: number, length: number): Piece {
	return { start: follow(end, curve, -length), curve, length }
}

function wrap(angle: number) {
	return ((angle % TURN) + TURN) % TURN
}

// How far from its mooring place the seaplane stops, so that its wing passes clear of the dock.
export const ALONGSIDE = 2.7

const BESIDE_THE_DOCK: Pose = {
	x: MOORING.x - Math.cos(MOORING.heading) * ALONGSIDE,
	z: MOORING.z + Math.sin(MOORING.heading) * ALONGSIDE,
	heading: MOORING.heading,
}

// The two ways round the island. "side" is 1 when the seaplane keeps the island on its left, as on
// its circle by Day, and -1 when it keeps it on its right: it then turns round before the dock.
type Way = {
	side: 1 | -1
	// The radius of its way round the island, and of its last turn.
	around: number
	lastTurn: number
	// Where it joins the way round, from the far side of the view: beside the volcano.
	joinsAt: number
	// When the dock is on the far side of the view too, its last turn starts a little before that point,
	// by this angle at most: there is no way round to follow, and it comes straight to its last turn.
	mayJoinLate: number
	// Which way it flies at the touchdown: 0 is straight towards the viewer, 1 to their right.
	comesTowards: number
	// How much farther to the side it comes in when it joins late, or the volcano would hide it.
	widensBy: number
}

const WAYS: readonly Way[] = [
	{
		side: 1,
		around: 15.2,
		lastTurn: 6,
		joinsAt: TURN / 4,
		mayJoinLate: 1.35,
		comesTowards: 0,
		widensBy: 1.5,
	},
	{
		side: -1,
		around: 21,
		lastTurn: 3,
		joinsAt: 0.35,
		mayJoinLate: 0.9,
		comesTowards: 0.2,
		widensBy: 0,
	},
]

// It touches the water this far from the way round, well beyond the island: any nearer, the palm
// trees and the volcano would hide it.
const RUN_IN = 20
const WIDEST = 0.7
// It leans into a wide turn before that.
const APPROACH_LENGTH = 40
const APPROACH_TURN = 0.3

export type LandingPath = {
	// The distance on the water, from the touchdown to the dock.
	run: number
	// The place at a distance from the touchdown, negative before it.
	at: (distance: number) => Pose
}

function pathAlong(way: Way, viewAngle: number): LandingPath {
	const { side, around, lastTurn } = way
	const { x, z, heading } = BESIDE_THE_DOCK
	const { sin, cos } = Math

	// The last turn touches both the way round the island and the straight line to the dock. Its
	// middle is found along that line ("ahead") and to the left of it.
	const middleToTheLeft = z * sin(heading) - x * cos(heading) - side * lastTurn
	const middleAhead = -Math.sqrt(
		(around - lastTurn) ** 2 - middleToTheLeft ** 2,
	)
	const straight = pieceBefore(
		BESIDE_THE_DOCK,
		0,
		x * sin(heading) + z * cos(heading) - middleAhead,
	)
	const middle = {
		x: straight.start.x + side * cos(heading) * lastTurn,
		z: straight.start.z - side * sin(heading) * lastTurn,
	}
	const turnsAt = Math.atan2(middle.x, middle.z)
	const turn = pieceBefore(
		straight.start,
		side / lastTurn,
		lastTurn * wrap(side * (heading - turnsAt) - TURN / 4),
	)

	const joinsAt = viewAngle + TURN / 2 + side * way.joinsAt
	const roundTheIsland = wrap(side * (turnsAt - joinsAt))
	const late =
		roundTheIsland > TURN - way.mayJoinLate ? TURN - roundTheIsland : 0
	const round = pieceBefore(
		turn.start,
		side / around,
		late > 0 ? 0 : around * roundTheIsland,
	)

	const towards = way.comesTowards + Math.min(way.widensBy * late, WIDEST)
	// Less than half a turn, to the left or to the right.
	const toTurn =
		wrap(round.start.heading - viewAngle - towards + TURN / 2) - TURN / 2
	const runIn = pieceBefore(round.start, toTurn / RUN_IN, RUN_IN)
	const approach = pieceBefore(
		runIn.start,
		(side * APPROACH_TURN) / APPROACH_LENGTH,
		APPROACH_LENGTH,
	)

	const pieces = [runIn, round, turn, straight]
	const run = pieces.reduce((sum, piece) => sum + piece.length, 0)
	return {
		run,
		at: (distance) => {
			if (distance < 0) {
				return follow(
					approach.start,
					approach.curve,
					approach.length + distance,
				)
			}
			let left = distance
			for (const { start, curve, length } of pieces) {
				if (left <= length) {
					return follow(start, curve, left)
				}
				left -= length
			}
			return BESIDE_THE_DOCK
		},
	}
}

// The shorter way round, for the view that the Visitor has when the Dusk is shown.
export function landingPath(viewAngle: number): LandingPath {
	const [first, second] = WAYS.map((way) => pathAlong(way, viewAngle))
	if (first === undefined || second === undefined) {
		throw new Error("The seaplane has no way to the dock.")
	}
	return first.run <= second.run ? first : second
}

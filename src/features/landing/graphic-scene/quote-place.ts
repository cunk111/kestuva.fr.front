import {
	QUOTE_BEHIND,
	QUOTE_HEIGHT,
	QUOTE_TO_THE_LEFT,
	type QuoteSettings,
} from "../quote/quote-settings"
import { type Direction, turnToStartingView } from "../starting-view"

// Where the middle of the words is, and how far they are turned around the vertical, in radians. They
// face the starting view, wherever it is around the island, and never move afterwards (plan 005, D2).
export function quotePlace(
	startingAngle: number,
	_place?: Pick<QuoteSettings, "behind" | "toTheLeft" | "height">,
): {
	position: Direction
	turn: number
} {
	return {
		position: turnToStartingView(
			[-QUOTE_TO_THE_LEFT, QUOTE_HEIGHT, -QUOTE_BEHIND],
			startingAngle,
		),
		turn: startingAngle,
	}
}

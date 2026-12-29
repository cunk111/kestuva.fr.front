import { type QuoteSettings, quoteSettings } from "../quote/quote-settings"
import { type Direction, turnToStartingView } from "../starting-view"

// Where the middle of the words is, and how far they are turned around the vertical, in radians. They
// face the starting view, wherever it is around the island, and never move afterwards (plan 005, D2).
export function quotePlace(
	startingAngle: number,
	{
		behind,
		toTheLeft,
		height,
	}: Pick<QuoteSettings, "behind" | "toTheLeft" | "height"> = quoteSettings(
		false,
	),
): {
	position: Direction
	turn: number
} {
	return {
		position: turnToStartingView([-toTheLeft, height, -behind], startingAngle),
		turn: startingAngle,
	}
}

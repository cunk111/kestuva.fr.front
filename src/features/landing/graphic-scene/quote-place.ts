import type { QuoteSettings } from "../quote/quote-settings"
import type { Direction } from "../starting-view"

export const quotePlace = (
	startingAngle: number,
	_settings: Pick<QuoteSettings, "size" | "distance" | "moveX" | "moveY">,
	_aspect: number,
): { position: Direction; width: number; turn: number } => ({
	position: [0, 0, 0],
	width: 1,
	turn: startingAngle,
})

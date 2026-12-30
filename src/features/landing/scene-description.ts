import type { Sky } from "@/features/theme/resolve-sky"
import type { Theme } from "@/features/theme/theme"
import type { Translator } from "@/i18n/translator"
import { QUOTE, QUOTE_AUTHOR } from "./quote/quote-words"

// The usual shapes of the moon, from the share of its disc that is lit.
function moonShape(phase: number) {
	const litShare = (1 - Math.cos(2 * Math.PI * phase)) / 2
	const isWaxing = phase < 0.5
	if (litShare >= 0.97) {
		return "full"
	}
	if (litShare > 0.6) {
		return isWaxing ? "waxingGibbous" : "waningGibbous"
	}
	if (litShare >= 0.4) {
		return isWaxing ? "waxingHalf" : "waningHalf"
	}
	if (litShare >= 0.1) {
		return isWaxing ? "waxingCrescent" : "waningCrescent"
	}
	return isWaxing ? "thinWaxingCrescent" : "thinWaningCrescent"
}

// What a screen reader announces for the Graphic Scene, with what its sky shows: the sliver of sun at Dusk and
// the moon at Night (AC5.4 of spec 001), and with the Quote (AC4.1 of spec 005). Without a sky, the description
// of the Fallback picture: one moment, with no landing, no parrot, no sun and no moon.
//
// Each Theme has its whole sentence in the file of texts: another language can put its words in another order.
export function describeScene(
	t: Translator<"Scene">,
	theme: Theme,
	sky?: Sky,
): string {
	const view = sky === undefined ? "still" : "moving"
	const words = { quote: QUOTE, author: QUOTE_AUTHOR }
	if (theme === "Night") {
		const moon = sky?.kind === "moon" ? moonShape(sky.phase) : "none"
		return t("Night", { ...words, moon })
	}
	return t(theme, { ...words, view })
}

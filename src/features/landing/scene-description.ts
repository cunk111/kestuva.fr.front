import type { Sky } from "./theme/resolve-sky"
import type { Theme } from "./theme/theme"

// How the description of each Theme opens: the time of day and its sky.
const SKY: Readonly<Record<Theme, string>> = {
	Day: "by day",
	Dusk: "at dusk, under an orange sky",
	Night: "at night, under the stars",
}

const HUT = "a wooden hut with a thatched roof and a black flag"
const LAKE_AND_DOCK =
	"a waterfall that runs down its side into a small lake edged with bushes, a wooden dock that reaches out over the sea"
const BEACH =
	"palm trees, a hammock hung between two of them, an open treasure chest full of gold"

const ISLAND: Readonly<Record<Theme, string>> = {
	Day: `a volcano with bubbling lava and a little smoke at its top, ${LAKE_AND_DOCK}, ${HUT}, ${BEACH}, an unlit campfire and hermit crabs on a sandy beach, surrounded by a turquoise sea.`,
	Dusk: `a volcano with glowing, bubbling lava and a little smoke at its top, ${LAKE_AND_DOCK}, ${HUT}, ${BEACH}, a burning campfire that lights the sand and hermit crabs on the beach, surrounded by a purple sea with orange reflections.`,
	Night: `a volcano with glowing, bubbling lava and a little smoke at its top, ${LAKE_AND_DOCK}, ${HUT}, "zzzz" rising from its window, ${BEACH}, an unlit campfire and hermit crabs on a sandy beach, surrounded by a dark blue sea.`,
}

// What a screen reader announces for the Graphic Scene (AC5.4), without the sun or the moon.
export const PICTURE_DESCRIPTIONS: Readonly<Record<Theme, string>> = {
	Day: `A small pirate island ${SKY.Day}: ${ISLAND.Day}`,
	Dusk: `A small pirate island ${SKY.Dusk}: ${ISLAND.Dusk}`,
	Night: `A small pirate island ${SKY.Night}: ${ISLAND.Night}`,
}

// The usual names of the moon's shapes, from the share of its disc that is lit.
function moonName(phase: number) {
	const litShare = (1 - Math.cos(2 * Math.PI * phase)) / 2
	const way = phase < 0.5 ? "waxing" : "waning"
	if (litShare >= 0.97) {
		return "full moon"
	}
	if (litShare > 0.6) {
		return `${way} gibbous moon`
	}
	if (litShare >= 0.4) {
		return `${way} half moon`
	}
	return litShare >= 0.1 ? `${way} crescent moon` : `thin ${way} crescent moon`
}

// What the sky adds to the description. The Day sun is left out: the starting view puts it behind
// the viewer, above the top of the screen.
function skyOf(theme: Theme, sky: Sky) {
	if (sky.kind === "moon") {
		return `${SKY[theme]}, with a ${moonName(sky.phase)} low over the sea`
	}
	return theme === "Dusk"
		? `${SKY.Dusk}, with the last sliver of the sun sinking into the sea`
		: SKY[theme]
}

// The description of the Graphic Scene for a Theme, with what its sky shows: the sliver of sun at
// Dusk and the moon at Night (AC5.4 of spec 001). Without a sky, as for the Fallback picture, the
// description of the island alone.
export function describeScene(theme: Theme, sky?: Sky): string {
	return sky === undefined
		? PICTURE_DESCRIPTIONS[theme]
		: `A small pirate island ${skyOf(theme, sky)}: ${ISLAND[theme]}`
}

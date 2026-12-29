import { QUOTE } from "./quote/quote-words"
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

// "life" is what flies or floats around the island (plan 004, D10).
const ISLAND: Readonly<Record<Theme, (life: string) => string>> = {
	Day: (life) =>
		`a volcano with bubbling lava and a little smoke at its top, ${LAKE_AND_DOCK}, ${life}, ${HUT}, ${BEACH}, an unlit campfire and hermit crabs on a sandy beach, surrounded by a turquoise sea.`,
	Dusk: (life) =>
		`a volcano with glowing, bubbling lava and a little smoke at its top, ${LAKE_AND_DOCK}, ${life}, ${HUT}, ${BEACH}, a burning campfire that lights the sand and hermit crabs on the beach, surrounded by a purple sea with orange reflections.`,
	Night: (life) =>
		`a volcano with glowing, bubbling lava and a little smoke at its top, ${LAKE_AND_DOCK}, ${life}, ${HUT}, "zzzz" rising from its window, ${BEACH}, an unlit campfire and hermit crabs on a sandy beach, surrounded by a dark blue sea.`,
}

const SCENE_LIFE: Readonly<Record<Theme, string>> = {
	Day: "a red seaplane circling the island, a red, blue and yellow parrot flying around the volcano",
	Dusk: "a red seaplane coming in to land and moor at the dock",
	Night: "a red seaplane moored at the dock",
}

// The Fallback picture shows one moment: no landing, and no parrot in view.
const PICTURE_LIFE: Readonly<Record<Theme, string>> = {
	Day: "a red seaplane flying over the sea",
	Dusk: "a red seaplane moored at the dock",
	Night: "a red seaplane moored at the dock",
}

const WORDS = `Beside it float the words ${QUOTE}.`

const describePicture = (theme: Theme) =>
	`A small pirate island ${SKY[theme]}: ${ISLAND[theme](PICTURE_LIFE[theme])} ${WORDS}`

// What a screen reader announces for the Fallback picture, without the sun or the moon (AC5.4), and with
// the Quote (AC4.3 of spec 005).
export const PICTURE_DESCRIPTIONS: Readonly<Record<Theme, string>> = {
	Day: describePicture("Day"),
	Dusk: describePicture("Dusk"),
	Night: describePicture("Night"),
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
// Dusk and the moon at Night (AC5.4 of spec 001), and with the Quote (AC4.1 of spec 005). Without a
// sky, the description of the Fallback picture.
export function describeScene(theme: Theme, sky?: Sky): string {
	return sky === undefined
		? PICTURE_DESCRIPTIONS[theme]
		: `A small pirate island ${skyOf(theme, sky)}: ${ISLAND[theme](SCENE_LIFE[theme])} ${WORDS}`
}

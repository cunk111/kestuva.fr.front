import type { Page } from "@playwright/test"

// The generator of Park and Miller: always the same numbers in the same order.
function replaceRandom(seed: number) {
	let state = seed
	Math.random = () => {
		state = (state * 48271) % 2147483647
		return state / 2147483647
	}
}

// Puts the cloud about 120° to the right of the starting view of the Night. The cloud drifts, and some
// tests compare two pictures of the stars to tell whether the view still turns: they look ahead and to
// the left, so the cloud must stay behind them, or it would seem to them that the view turns.
const CLOUD_BEHIND = 80

// Gives the page the same random numbers at every opening, so the cloud is always the same. Another
// seed gives another cloud. To be called before the page is opened.
export async function fixRandom(page: Page, seed = CLOUD_BEHIND) {
	await page.addInitScript(replaceRandom, seed)
}

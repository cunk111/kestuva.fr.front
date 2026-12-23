import type { Page } from "@playwright/test"

// The generator of Park and Miller: always the same numbers in the same order.
function replaceRandom(seed: number) {
	let state = seed
	Math.random = () => {
		state = (state * 48271) % 2147483647
		return state / 2147483647
	}
}

// Gives the page the same random numbers at every opening, so the cloud is always the same. To be
// called before the page is opened.
export async function fixRandom(page: Page) {
	await page.addInitScript(replaceRandom, 29)
}

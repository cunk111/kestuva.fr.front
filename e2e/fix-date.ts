import type { Page } from "@playwright/test"

function replaceDate(now: number) {
	const NativeDate = Date
	window.Date = new Proxy(NativeDate, {
		construct: (target, args, newTarget) =>
			Reflect.construct(target, args.length === 0 ? [now] : args, newTarget),
		get: (target, key) =>
			key === "now" ? () => now : Reflect.get(target, key),
	})
}

// Stops the date of the page at a given moment, before or after the page is opened.
// Not `page.clock`: it also replaces `requestAnimationFrame` by a timer, so the Graphic Scene no
// longer waits for the browser between two pictures. With software WebGL on a CI runner, the
// pictures then pile up and the clicks of Playwright never get their turn.
export async function fixDate(page: Page, now: string) {
	const time = new Date(now).getTime()
	await page.addInitScript(replaceDate, time)
	await page.evaluate(replaceDate, time)
}

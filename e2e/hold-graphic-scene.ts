import type { Page } from "@playwright/test"

// Keeps the Graphic Scene from ever becoming ready, so that the loading state can be tested at
// leisure. Scripts listed in the page's HTML go through; any script asked for later belongs to the
// lazily loaded scene, and its request is left unanswered.
export async function holdGraphicScene(page: Page) {
	const html = await (await page.request.get("/")).text()

	await page.route("**/_next/static/**/*.js*", async (route) => {
		const { pathname } = new URL(route.request().url())
		if (html.includes(pathname)) {
			await route.continue()
		}
	})
}

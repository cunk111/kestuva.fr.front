import { type BrowserContext, expect, type Page, test } from "@playwright/test"
import { holdGraphicScene } from "./hold-graphic-scene"

const DAY = 24 * 60 * 60

const form = (page: Page) => page.getByRole("heading", { level: 1 })

// The form does it with 009-T9. The Demo User is that of scripts/start-test-back.sh.
async function signIn(page: Page) {
	const answer = await page.evaluate(async () => {
		const response = await fetch("/api/session", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				email: "demo@example.com",
				password: "a-fictional-password",
			}),
		})
		return { status: response.status, body: await response.json() }
	})
	expect(answer).toEqual({
		status: 200,
		body: { user: { name: "Robinson Crusoe" } },
	})
}

async function sessionCookie(context: BrowserContext) {
	const [cookie, ...others] = await context.cookies()
	expect(others).toEqual([])
	if (cookie === undefined) {
		throw new Error("The browser has no cookie.")
	}
	return cookie
}

// What the page learns when it opens.
async function openAndHearWhoIsThere(page: Page, path: string) {
	const [answer] = await Promise.all([
		page.waitForResponse("/api/session"),
		page.goto(path),
	])
	return answer.json()
}

test.describe("Session, with the real back", () => {
	test.use({ viewport: { width: 640, height: 400 } })
	test.beforeEach(({ page }) => holdGraphicScene(page))

	test("lasts for 7 days after the last visit, in a cookie that comes through the relay (AC1.5)", async ({
		page,
		context,
	}) => {
		expect(await openAndHearWhoIsThere(page, "/")).toEqual({ user: null })
		await signIn(page)
		const first = await sessionCookie(context)
		expect(first).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" })
		expect(first.expires - Date.now() / 1000).toBeGreaterThan(7 * DAY - 60)
		// The end of the cookie is in whole seconds.
		await page.waitForTimeout(1_100)

		expect(await openAndHearWhoIsThere(page, "/")).toEqual({
			user: { name: "Robinson Crusoe" },
		})

		const next = await sessionCookie(context)
		expect(next.expires).toBeGreaterThan(first.expires)
	})

	test("sends a signed-in User from the sign-in to the island, without the form (AC1.6)", async ({
		page,
	}) => {
		await page.goto("/")
		await signIn(page)

		const response = await page.goto("/sign-in")

		// By the server: the page of the sign-in was never sent.
		const redirected = response?.request().redirectedFrom()
		expect(new URL(redirected?.url() ?? "").pathname).toBe("/sign-in")
		await expect(page).toHaveURL("/")
		await expect(page.getByRole("radiogroup")).toBeVisible()
		await expect(form(page)).toHaveCount(0)
	})

	test("is over for a User who has signed out, who sees the form again", async ({
		page,
		context,
	}) => {
		await page.goto("/")
		await signIn(page)
		const { name, value } = await sessionCookie(context)
		const status = await page.evaluate(
			async () => (await fetch("/api/session", { method: "DELETE" })).status,
		)
		expect(status).toBe(204)
		expect(await context.cookies()).toEqual([])

		// Even with a copy of the old cookie.
		await context.addCookies([{ name, value, url: page.url() }])
		await page.goto("/sign-in")

		await expect(page).toHaveURL("/sign-in")
		await expect(form(page)).toBeVisible()
	})
})

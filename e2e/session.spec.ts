import { randomBytes } from "node:crypto"
import { type BrowserContext, expect, type Page, test } from "@playwright/test"
import { holdGraphicScene } from "./hold-graphic-scene"
import { playPictures, stopTime } from "./step-time"

const DAY = 24 * 60 * 60

const button = (page: Page, name: string) =>
	page.getByRole("button", { name, exact: true })
const form = (page: Page) => page.getByRole("heading", { level: 1 })

// Without the form. The Demo User is that of scripts/start-test-back.sh.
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
	test.beforeEach(async ({ page }) => {
		// Each test comes from an address of its own, so that they do not share the limit on attempts.
		await page.setExtraHTTPHeaders({
			"x-forwarded-for": `10.${[...randomBytes(3)].join(".")}`,
		})
		await holdGraphicScene(page)
	})

	test("starts with the Demo User, and brings back the same island (AC1.1, AC2.2)", async ({
		page,
	}) => {
		await page.goto("/")
		await page.getByRole("radio", { name: "Dusk" }).click()
		await button(page, "Menu").click()
		await page.getByRole("menuitem", { name: "Sign in" }).click()
		await button(page, "Use the Demo User").click()
		await expect(page.getByLabel("Email")).toHaveValue("demo@example.com")
		await expect(button(page, "Sign in")).toBeFocused()
		await page.keyboard.press("Enter")

		await expect(page).toHaveURL("/")
		await expect(form(page)).toHaveCount(0)
		await expect(page.getByRole("radio", { name: "Dusk" })).toBeChecked()
		// Forward is not a way to the form either (AC1.6).
		await page.goForward()
		await expect(page).toHaveURL("/")
		await expect(form(page)).toHaveCount(0)
		expect(await openAndHearWhoIsThere(page, "/")).toEqual({
			user: { name: "Robinson Crusoe" },
		})
	})

	test("shows the name in the Menu, and signs out for good (AC3.1, AC3.2)", async ({
		page,
		context,
	}) => {
		const entry = (name: string) => page.getByRole("menuitem", { name })
		await page.goto("/")
		await button(page, "Menu").click()
		await entry("Sign in").click()
		await button(page, "Use the Demo User").click()
		await expect(button(page, "Sign in")).toBeFocused()
		await page.keyboard.press("Enter")
		await expect(button(page, "Menu")).toBeFocused()

		await page.keyboard.press("Enter")
		await expect(
			page.getByRole("group", { name: "Robinson Crusoe" }),
		).toBeVisible()
		await expect(entry("Sign in")).toHaveCount(0)
		await page.keyboard.press("Escape")

		// One more page, to have a page of a signed-in User to go back to.
		await page.goto("/?again")
		await button(page, "Menu").click()
		await entry("Sign out").click()
		await expect(page.getByRole("menu")).toHaveCount(0)
		await expect(button(page, "Menu")).toBeFocused()
		await expect(page).toHaveURL("/?again")
		expect(await context.cookies()).toEqual([])

		await page.goBack()
		await expect(page).toHaveURL("/")
		await button(page, "Menu").click()
		await expect(entry("Sign in")).toBeVisible()
		await expect(page.getByText("Robinson Crusoe")).toHaveCount(0)
	})

	test("starts from the address of the sign-in too (AC1.1)", async ({
		page,
	}) => {
		await page.goto("/sign-in")
		await button(page, "Use the Demo User").click()
		await expect(button(page, "Sign in")).toBeFocused()
		await button(page, "Sign in").click()

		await expect(page).toHaveURL("/")
		await expect(form(page)).toHaveCount(0)
	})

	test("is refused after many wrong attempts, even with the right password (AC1.2, AC4.1)", async ({
		page,
	}) => {
		await page.goto("/sign-in")
		await page.getByLabel("Email").fill("demo@example.com")
		await page.getByLabel("Password", { exact: true }).fill("not this one")
		for (let attempt = 0; attempt < 10; attempt += 1) {
			await Promise.all([
				page.waitForResponse("/api/session"),
				button(page, "Sign in").click(),
			])
			await expect(
				page.getByText("The email or the password is wrong."),
			).toBeVisible()
		}

		await button(page, "Use the Demo User").click()
		await expect(button(page, "Sign in")).toBeFocused()
		await button(page, "Sign in").click()

		await expect(
			page.getByText("Too many attempts. Try again in 5 minutes."),
		).toBeVisible()
		await expect(page).toHaveURL("/sign-in")
	})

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

test.describe("Way back to the island after the sign-in", () => {
	// Few pixels: without a GPU, a large scene is slow.
	const SCREEN = { width: 320, height: 568 }
	test.use({ viewport: SCREEN })

	const ring = (page: Page) =>
		page.locator('[data-phase] > [class*="porthole"]')

	// The width of the ring, from outside to outside and from inside to inside, after each picture.
	async function followRing(page: Page) {
		const screen = page.locator("[data-phase]")
		const widths: { outside: number; inside: number }[] = []
		await expect(screen).not.toHaveAttribute("data-phase", "open")
		while ((await screen.count()) > 0 && widths.length < 40) {
			const width = await ring(page).evaluateAll(([element]) =>
				element === undefined
					? null
					: {
							outside: element.getBoundingClientRect().width,
							inside: element.clientWidth,
						},
			)
			if (width !== null) {
				widths.push(width)
			}
			await playPictures(page, 1)
		}
		return widths
	}

	test.beforeEach(async ({ page }) => {
		await page.setExtraHTTPHeaders({
			"x-forwarded-for": `10.${[...randomBytes(3)].join(".")}`,
		})
		await stopTime(page)
		await page.goto("/sign-in")
		// The Fallback picture leaves the Porthole when the scene is there.
		await expect(page.locator("img")).toBeVisible()
		await expect(page.locator("img")).toHaveCount(0, { timeout: 30_000 })
	})

	test("goes through the Porthole, whose ring leaves the screen (AC1.7)", async ({
		page,
	}) => {
		const place = await ring(page).boundingBox()
		await button(page, "Use the Demo User").click()
		await expect(button(page, "Sign in")).toBeFocused()
		await page.keyboard.press("Enter")

		const widths = await followRing(page)

		expect(widths.length).toBeGreaterThan(10)
		for (const [index, { outside }] of widths.slice(1).entries()) {
			expect(outside).toBeGreaterThanOrEqual(widths[index]?.outside ?? 0)
		}
		// The Porthole is in the middle, near the top: the bottom corners are the last to come in.
		const { y = 0, height = 0 } = place ?? {}
		const farthest = Math.hypot(
			SCREEN.width / 2,
			SCREEN.height - (y + height / 2),
		)
		expect(widths.at(-1)?.inside).toBeGreaterThan(2 * farthest)
		await expect(page).toHaveURL("/")
	})

	test("keeps the Porthole as it is for a Visitor who does not sign in (AC1.7)", async ({
		page,
	}) => {
		await button(page, "Not now").click()

		const widths = await followRing(page)

		expect(widths.length).toBeGreaterThan(5)
		expect(new Set(widths.map(({ outside }) => outside)).size).toBe(1)
	})
})

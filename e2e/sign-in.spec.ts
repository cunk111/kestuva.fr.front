import AxeBuilder from "@axe-core/playwright"
import { expect, type Locator, type Page, test } from "@playwright/test"
import { holdGraphicScene } from "./hold-graphic-scene"
import { measureAllContrasts, measureContrasts } from "./measure-contrast"

// Without a GPU, a slow CI runner can take more than a second for each picture of a trip.
const TRIP_TIMEOUT_MS = 30_000

const THEMES = ["Day", "Dusk", "Night"] as const

const SCREENS = [
	{ name: "a computer", viewport: { width: 1000, height: 640 } },
	{ name: "a phone", viewport: { width: 390, height: 844 } },
	// The narrowest screen that WCAG 2.2 asks for (1.4.10).
	{ name: "a small phone", viewport: { width: 320, height: 568 } },
] as const

const title = (page: Page) => page.getByRole("heading", { level: 1 })
const email = (page: Page) => page.getByLabel("Email")
const password = (page: Page) => page.getByLabel("Password", { exact: true })
const button = (page: Page, name: string) =>
	page.getByRole("button", { name, exact: true })
const themeToggle = (page: Page) => page.getByRole("radiogroup")

async function goToSignIn(page: Page) {
	await button(page, "Menu").click()
	await page.getByRole("menuitem", { name: "Sign in" }).click()
	// The title takes the focus a moment after it shows.
	await expect(title(page)).toBeFocused({ timeout: TRIP_TIMEOUT_MS })
}

// A picture says nothing about what the form is over in another direction of the view. Black and white
// are the two extremes, so what holds on both holds on any scene (plan 008, D5). The scene itself never
// starts: it would only make a CI runner without a GPU slower.
async function openOverPlainScene(page: Page) {
	await holdGraphicScene(page)
	await page.goto("/")
	await page.addStyleTag({
		content: `
			* { transition: none !important; }
			[data-theme]:has(h1) > :not(:last-child) { display: none; }
		`,
	})
}

const showBehind = (page: Page, colour: "#000" | "#fff") =>
	page.locator("[data-theme]").evaluate((scene, background) => {
		scene.style.background = background
	}, colour)

async function goToSignInIn(page: Page, theme: (typeof THEMES)[number]) {
	if (new URL(page.url()).pathname === "/sign-in") {
		await page.goBack()
	}
	await page.getByRole("radio", { name: theme }).click()
	await goToSignIn(page)
}

async function expectNoViolation(page: Page) {
	const { violations } = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
		.analyze()
	expect(violations).toEqual([])
}

async function boxOf(control: Locator) {
	const box = await control.boundingBox()
	if (box === null) {
		throw new Error("The control has no place on the page.")
	}
	return box
}

// The colour of one point of the page, as "red,green,blue".
async function colourAt(page: Page, x: number, y: number) {
	const picture = await page.screenshot({
		clip: { x: Math.round(x), y: Math.round(y), width: 1, height: 1 },
	})
	return page.evaluate(async (source) => {
		const image = new Image()
		image.src = `data:image/png;base64,${source}`
		await image.decode()
		const context = new OffscreenCanvas(1, 1).getContext("2d")
		if (context === null) {
			throw new Error("This browser cannot read pictures.")
		}
		context.drawImage(image, 0, 0)
		return context.getImageData(0, 0, 1, 1).data.slice(0, 3).join()
	}, picture.toString("base64"))
}

test.describe("Address of the sign-in", () => {
	test.use({ viewport: { width: 640, height: 400 } })

	test("opens the form at once, with the focus on its title (AC2.6, AC5.2)", async ({
		page,
	}) => {
		await page.goto("/sign-in")

		await expect(title(page)).toBeFocused()
		await expect(page).toHaveTitle("Sign in to Kestuv'Island")
		await page.keyboard.press("Tab")
		await expect(button(page, "Use the Demo User")).toBeFocused()
		await page.keyboard.press("Tab")
		await expect(email(page)).toBeFocused()
		await expect(themeToggle(page)).toHaveCount(0)
		await expect(button(page, "Pause animation")).toHaveCount(0)

		await page.reload()
		await expect(title(page)).toBeFocused()
	})

	test("leads to the island, even when it was opened directly (AC4.1)", async ({
		page,
	}) => {
		await page.goto("/sign-in")
		await button(page, "Not now").click()

		await expect(page).toHaveURL("/")
		await expect(page).toHaveTitle("Kestuv'Island")
		await expect(themeToggle(page)).toBeVisible()
		await expect(title(page)).toHaveCount(0)
	})

	for (const { way, leave } of [
		{
			way: "the close button",
			leave: (page: Page) => button(page, "Back to the island").click(),
		},
		{
			way: "Not now",
			leave: (page: Page) => button(page, "Not now").click(),
		},
		{
			// Twice: a second press must not leave the site.
			way: "Escape",
			leave: async (page: Page) => {
				await page.keyboard.press("Escape")
				await page.keyboard.press("Escape")
			},
		},
		{
			way: "the Back button of the browser",
			leave: async (page: Page) => {
				await page.goBack()
			},
		},
	]) {
		test(`leads back to the same island with ${way} (AC4.1 to AC4.3)`, async ({
			page,
		}) => {
			// Two trips can be longer than the time that a test has.
			test.slow()
			await page.goto("/")
			await page.getByRole("radio", { name: "Dusk" }).click()
			await goToSignIn(page)

			await leave(page)

			await expect(page).toHaveURL("/")
			await expect(page.getByRole("radio", { name: "Dusk" })).toBeChecked()
			await expect(title(page)).toHaveCount(0, { timeout: TRIP_TIMEOUT_MS })
		})
	}

	test("works without the Graphic Scene (AC5.1)", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await page.goto("/sign-in")

		await expect(title(page)).toBeFocused()
		await expectNoViolation(page)
	})
})

test.describe("Porthole", () => {
	const picture = (page: Page) => page.getByRole("img", { name: /island/i })

	async function expectPictureInPorthole(page: Page, file: string) {
		await expect
			.poll(() =>
				picture(page).evaluate((element) =>
					element instanceof HTMLImageElement && element.naturalWidth > 0
						? new URL(element.currentSrc).pathname
						: "not a loaded picture",
				),
			)
			.toBe(file)
	}

	for (const { name, viewport, isBeside } of [
		{ ...SCREENS[0], isBeside: true },
		{ ...SCREENS[1], isBeside: false },
		{ ...SCREENS[2], isBeside: false },
	]) {
		test(`shows the Fallback picture of each Theme without the scene, on ${name} (AC2.4, AC5.1)`, async ({
			page,
		}) => {
			await page.emulateMedia({ reducedMotion: "reduce" })
			await page.setViewportSize(viewport)
			await page.goto("/")

			for (const theme of THEMES) {
				await goToSignInIn(page, theme)

				await expectPictureInPorthole(
					page,
					`/fallback/${theme.toLowerCase()}-portrait.webp`,
				)
				await expectNoViolation(page)
			}
			const porthole = await boxOf(picture(page))
			const form = await boxOf(page.getByRole("region"))
			expect(porthole.width).toBeCloseTo(porthole.height, 0)
			if (isBeside) {
				expect(form.x + form.width).toBeLessThanOrEqual(porthole.x)
			} else {
				expect(porthole.y + porthole.height).toBeLessThanOrEqual(form.y)
			}
			// The veil is opaque around it, and nothing is over its middle.
			const middle = porthole.y + porthole.height / 2
			const [inside, outside] = [
				await colourAt(page, porthole.x + porthole.width / 2, middle),
				await colourAt(page, porthole.x - 8, middle),
			]
			expect(inside).not.toBe(outside)
		})
	}

	test("shows the Fallback picture until the scene is ready (AC5.1)", async ({
		page,
	}) => {
		await holdGraphicScene(page)
		await page.emulateMedia({ reducedMotion: "no-preference" })
		await page.goto("/sign-in")

		await expectPictureInPorthole(
			page,
			await page
				.locator("[data-theme]")
				.evaluate(
					({ dataset }) =>
						`/fallback/${dataset.theme?.toLowerCase()}-portrait.webp`,
				),
		)
		await expect(page.getByRole("status")).toHaveCount(0)
	})

	test("leaves the whole page to the form when it is enlarged by 400 % (AC5.3)", async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await page.setViewportSize({ width: 320, height: 256 })
		await page.goto("/sign-in")

		await expect(title(page)).toBeFocused()
		await expect(picture(page)).toHaveCount(0)
		await button(page, "Not now").scrollIntoViewIfNeeded()
		await expect(button(page, "Not now")).toBeInViewport({ ratio: 1 })
	})
})

test.describe("Look of the form", () => {
	// Up to 48 screenshots a test.
	test.describe.configure({ timeout: 90_000 })
	// High enough for the whole form.
	test.use({ viewport: { width: 480, height: 720 } })

	for (const { name, viewport } of SCREENS) {
		for (const theme of THEMES) {
			test(`can be read over any scene, on ${name}, in the ${theme} Theme (AC5.3)`, async ({
				page,
			}) => {
				await page.setViewportSize(viewport)
				await openOverPlainScene(page)

				await goToSignInIn(page, theme)
				await expectNoViolation(page)
				await email(page).fill("ada")
				await email(page).fill("")
				await button(page, "Sign in").click()
				await expect(page.getByText("Enter your password.")).toBeVisible()
				await expectNoViolation(page)
				await email(page).fill("ada@example.com")
				await page.mouse.move(1, 1)

				for (const behind of ["#000", "#fff"] as const) {
					await showBehind(page, behind)
					const texts = [
						{ what: "title", words: title(page) },
						{ what: "sentence", words: page.getByText("Sign in to pick up") },
						{ what: "label", words: page.getByText("Email", { exact: true }) },
						{ what: "typed text", words: email(page) },
						{ what: "Show", words: button(page, "Show password") },
						{ what: "message", words: page.getByText("Enter your password.") },
						{ what: "Sign in", words: button(page, "Sign in") },
						{ what: "Not now", words: button(page, "Not now") },
						{ what: "Demo User", words: button(page, "Use the Demo User") },
					]
					const all = await measureAllContrasts(texts.map(({ words }) => words))
					for (const [index, { what }] of texts.entries()) {
						const contrasts = all[index] ?? []
						expect(contrasts.length, what).toBeGreaterThan(20)
						expect
							.soft(contrasts[0], `${what}, ${theme}, on ${behind}`)
							.toBeGreaterThanOrEqual(4.5)
					}
				}
			})
		}

		test(`fits on ${name}, with controls large enough for a finger (AC5.3)`, async ({
			page,
		}) => {
			await page.setViewportSize(viewport)
			await openOverPlainScene(page)
			await goToSignIn(page)
			await button(page, "Sign in").click()

			for (const control of [
				email(page),
				password(page),
				button(page, "Show password"),
				button(page, "Sign in"),
				button(page, "Not now"),
				button(page, "Use the Demo User"),
				button(page, "Back to the island"),
			]) {
				// Playwright's own way does not scroll for the last fraction of a pixel.
				await control.evaluate((element) =>
					element.scrollIntoView({ block: "center" }),
				)
				await expect(control).toBeInViewport({ ratio: 1 })
				const { width, height } = await boxOf(control)
				expect(width).toBeGreaterThanOrEqual(44)
				expect(height).toBeGreaterThanOrEqual(44)
			}
		})
	}

	test("shows a refusal, then the wait, that can be read over any scene (spec 009, AC5.1)", async ({
		page,
	}) => {
		await openOverPlainScene(page)

		for (const theme of THEMES) {
			await goToSignInIn(page, theme)
			await page.route("/api/session", (route) =>
				route.fulfill({ status: 401, json: { error: "wrong-credentials" } }),
			)
			await email(page).fill("ada@example.com")
			await password(page).fill("open sesame")
			await button(page, "Sign in").click()
			const refusal = page.getByText("The email or the password is wrong.")
			await expect(refusal).toBeVisible()
			await expect(button(page, "Sign in")).toBeFocused()
			await expectNoViolation(page)
			for (const behind of ["#000", "#fff"] as const) {
				await showBehind(page, behind)
				const contrasts = await measureContrasts(refusal)
				expect(contrasts.length).toBeGreaterThan(20)
				expect.soft(contrasts[0], theme).toBeGreaterThanOrEqual(4.5)
			}

			// Never answered.
			await page.unroute("/api/session")
			await page.route("/api/session", () => {})
			await button(page, "Sign in").click()
			await expect(button(page, "Signing in…")).toBeFocused()
			await expect(refusal).toHaveCount(0)
			await expectNoViolation(page)
			await page.unroute("/api/session")
		}
	})

	test("has a solid main button and a translucent secondary one (spec 008, AC3.4)", async ({
		page,
	}) => {
		await openOverPlainScene(page)

		for (const theme of THEMES) {
			await goToSignInIn(page, theme)
			const colours = async (name: string) => {
				const { x, y, height } = await boxOf(button(page, name))
				await showBehind(page, "#000")
				const onBlack = await colourAt(page, x + 10, y + height / 2)
				await showBehind(page, "#fff")
				return [onBlack, await colourAt(page, x + 10, y + height / 2)]
			}

			const [mainOnBlack, mainOnWhite] = await colours("Sign in")
			expect.soft(mainOnBlack, theme).toBe(mainOnWhite)
			const [quietOnBlack, quietOnWhite] = await colours("Not now")
			expect.soft(quietOnBlack, theme).not.toBe(quietOnWhite)
			// More solid under the mouse (AC3.1).
			await button(page, "Not now").hover()
			const [onBlack, onWhite] = await colours("Not now")
			expect.soft(onBlack, theme).toBe(onWhite)
			await page.mouse.move(1, 1)
		}
	})

	test("has a double ring around the control that has the focus (spec 008, AC3.2)", async ({
		page,
	}) => {
		await openOverPlainScene(page)

		for (const theme of THEMES) {
			await goToSignInIn(page, theme)
			for (const control of [
				email(page),
				button(page, "Sign in"),
				button(page, "Not now"),
				button(page, "Back to the island"),
			]) {
				// A key first: browsers show the focus only to those who use the keyboard.
				await page.keyboard.press("Shift")
				await control.focus()
				const { x, y, height } = await boxOf(control)
				const inner = await colourAt(page, x - 2, y + height / 2)
				const outer = await colourAt(page, x - 5, y + height / 2)
				// Tells a ring that is missing from a focus that has gone elsewhere.
				await expect(control).toBeFocused()
				expect.soft(inner, theme).not.toBe(outer)
			}
		}
	})
})

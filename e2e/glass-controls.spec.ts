import { expect, type Locator, type Page, test } from "@playwright/test"
import { measureContrasts } from "./measure-contrast"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const THEMES = ["Day", "Dusk", "Night"] as const

// The contrasts of WCAG 2.2 level AA: for words (1.4.3) and for pictures (1.4.11).
const WORDS = 4.5
const PICTURE = 3

const hint = (page: Page) =>
	page.getByText(/near an edge .*to look around/).filter({ visible: true })
// One Theme of the Theme toggle: its picture, its name and all that reacts to a click.
const option = (page: Page, theme: (typeof THEMES)[number]) =>
	page.locator("label", { has: page.getByRole("radio", { name: theme }) })
const pauseToggle = (page: Page) =>
	page.getByRole("button", { name: "Pause animation" })

// The hint goes away on its own after 8 seconds: less than the time to measure it.
function keepHint() {
	const nativeSetTimeout = window.setTimeout
	window.setTimeout = new Proxy(nativeSetTimeout, {
		apply: (target, self, args) =>
			args[1] === 8_000 ? 0 : Reflect.apply(target, self, args),
	})
}

async function openPausedScene(page: Page) {
	await page.addInitScript(keepHint)
	await page.goto("/")
	await expect(page.getByRole("img", { name: /island/i })).toBeVisible({
		timeout: SCENE_TIMEOUT_MS,
	})
	// Also stops the lights of the hint.
	await pauseToggle(page).click()
	// A colour that fades would be measured half way.
	await page.addStyleTag({
		content: "* { transition: none !important; } canvas { opacity: 0; }",
	})
}

async function choose(page: Page, theme: (typeof THEMES)[number]) {
	await page.getByRole("radio", { name: theme }).click()
	// Away from the controls, which change under the mouse.
	await page.mouse.move(10, 10)
}

// In place of the scene. Any scene is between black and white, so what holds on both holds in every
// direction of the view (plan 008, D5).
const showBehind = (page: Page, colour: "#000" | "#808080" | "#fff") =>
	page.getByRole("application").evaluate((scene, background) => {
		scene.style.background = background
	}, colour)

// The colour of one point of the page, from 0 to 255 for red, green and blue.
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
		const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data
		return { red, green, blue }
	}, picture.toString("base64"))
}

type Colour = Awaited<ReturnType<typeof colourAt>>

const brightness = ({ red, green, blue }: Colour) => (red + green + blue) / 3

function contrast(one: Colour, other: Colour) {
	const luminance = ({ red, green, blue }: Colour) => {
		const [r = 0, g = 0, b = 0] = [red, green, blue].map((channel) => {
			const value = channel / 255
			return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
		})
		return 0.2126 * r + 0.7152 * g + 0.0722 * b
	}
	const [darker = 0, lighter = 0] = [luminance(one), luminance(other)].sort(
		(a, b) => a - b,
	)
	return (lighter + 0.05) / (darker + 0.05)
}

async function boxOf(control: Locator) {
	const box = await control.boundingBox()
	if (box === null) {
		throw new Error("The control has no place on the page.")
	}
	return box
}

// The glass itself, between the left end of the pill and what is drawn on it.
async function glassColour(control: Locator) {
	const { x, y, height } = await boxOf(control)
	return colourAt(control.page(), x + 8, y + height / 2)
}

// Up to thirty-six screenshots a test, on a CI runner without a GPU.
test.describe.configure({ timeout: 90_000 })

test.describe("Glass of the Pause toggle and of the hint", () => {
	test.use({
		viewport: { width: 640, height: 400 },
		storageState: { cookies: [], origins: [] },
	})

	test("lets the scene through, pale by Day, dark at Dusk and at Night (spec 008, AC1.1, AC1.2)", async ({
		page,
	}) => {
		await openPausedScene(page)

		for (const theme of THEMES) {
			await choose(page, theme)
			for (const { name, control, least } of [
				{ name: "Pause toggle", control: pauseToggle(page), least: 110 },
				// Its words need a glass a little less clear (plan 008, D5).
				{ name: "hint", control: hint(page), least: 80 },
			]) {
				await showBehind(page, "#000")
				const onBlack = brightness(await glassColour(control))
				await showBehind(page, "#fff")
				const onWhite = brightness(await glassColour(control))

				const what = `${name}, ${theme}`
				expect.soft(onWhite - onBlack, what).toBeGreaterThan(least)
				// On a scene that is neither pale nor dark, the glass is what makes the difference.
				await showBehind(page, "#808080")
				const onGrey = brightness(await glassColour(control))
				if (theme === "Day") {
					expect.soft(onGrey, what).toBeGreaterThan(150)
				} else {
					expect.soft(onGrey, what).toBeLessThan(120)
				}
			}
		}
	})

	test("can be read over any scene, in the three Themes (spec 008, AC4.1)", async ({
		page,
	}) => {
		await openPausedScene(page)

		for (const theme of THEMES) {
			await choose(page, theme)
			for (const behind of ["#000", "#fff"] as const) {
				await showBehind(page, behind)
				for (const { name, control, least } of [
					{ name: "Pause toggle", control: pauseToggle(page), least: PICTURE },
					{ name: "hint", control: hint(page), least: WORDS },
				]) {
					const contrasts = await measureContrasts(control)
					expect(contrasts.length).toBeGreaterThan(20)
					expect
						.soft(contrasts[0], `${name}, ${theme}, on ${behind}`)
						.toBeGreaterThanOrEqual(least)
				}
			}
		}
	})

	for (const { wish, features } of [
		{
			wish: "less transparency",
			features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
		},
		{
			wish: "more contrast",
			features: [{ name: "prefers-contrast", value: "more" }],
		},
	]) {
		test(`is opaque for those who ask for ${wish} (spec 008, AC4.4)`, async ({
			page,
		}) => {
			const session = await page.context().newCDPSession(page)
			await session.send("Emulation.setEmulatedMedia", { features })
			await openPausedScene(page)

			for (const theme of THEMES) {
				await choose(page, theme)
				for (const control of [pauseToggle(page), hint(page)]) {
					await showBehind(page, "#000")
					const onBlack = await glassColour(control)
					await showBehind(page, "#fff")
					expect.soft(await glassColour(control), theme).toEqual(onBlack)
				}
			}
		})
	}
})

test.describe("Pause toggle", () => {
	test.use({ viewport: { width: 640, height: 400 } })

	test("is large enough for a finger (spec 008, AC4.2)", async ({ page }) => {
		await page.goto("/")

		const { width, height } = await boxOf(pauseToggle(page))
		expect(width).toBeGreaterThanOrEqual(44)
		expect(height).toBeGreaterThanOrEqual(44)
	})

	test("is more solid under the mouse, paused or not (spec 008, AC3.1)", async ({
		page,
	}) => {
		await openPausedScene(page)
		const isOpaque = async () => {
			await showBehind(page, "#000")
			const onBlack = await glassColour(pauseToggle(page))
			await showBehind(page, "#fff")
			const onWhite = await glassColour(pauseToggle(page))
			return contrast(onBlack, onWhite) < 1.05
		}

		for (const theme of THEMES) {
			await choose(page, theme)
			await pauseToggle(page).hover()
			expect.soft(await isOpaque(), `${theme}, paused`).toBe(true)
		}
		await pauseToggle(page).click()
		expect(await isOpaque(), "Night, moving").toBe(true)
	})

	test("has a double ring with the keyboard focus, visible on any scene (spec 008, AC3.2)", async ({
		page,
	}) => {
		await openPausedScene(page)

		for (const theme of THEMES) {
			await choose(page, theme)
			await page.keyboard.press("Tab")
			await expect(pauseToggle(page)).toBeFocused()

			const { x, y, height } = await boxOf(pauseToggle(page))
			const inner = await colourAt(page, x - 2, y + height / 2)
			const outer = await colourAt(page, x - 5, y + height / 2)
			// Two colours at 9:1 leave no scene at less than 3:1 from both of them.
			expect.soft(contrast(inner, outer), theme).toBeGreaterThan(9)
		}
	})
})

test.describe("Theme toggle", () => {
	test.use({ viewport: { width: 640, height: 400 } })

	// Seen, and not only in the page: a name that is cut off does not count.
	const nameOf = (page: Page, theme: (typeof THEMES)[number]) =>
		option(page, theme).getByText(theme, { exact: true }).first()
	const nameAbove = (page: Page, theme: (typeof THEMES)[number]) =>
		option(page, theme).getByText(theme, { exact: true }).last()

	for (const { screen, viewport } of [
		{ screen: "a computer", viewport: { width: 640, height: 400 } },
		// The narrowest screen that WCAG 2.2 asks for (1.4.10).
		{ screen: "a phone", viewport: { width: 320, height: 640 } },
	]) {
		test(`shows the name of the active Theme only, on ${screen} (spec 008, AC2.2)`, async ({
			page,
		}) => {
			await page.setViewportSize(viewport)
			await openPausedScene(page)

			for (const active of THEMES) {
				await choose(page, active)
				for (const theme of THEMES) {
					const name = expect.soft(
						nameOf(page, theme),
						`${theme}, when ${active} is active`,
					)
					await (theme === active
						? name.toBeInViewport({ ratio: 0.99 })
						: name.not.toBeInViewport())
				}
				const { width, height } = await boxOf(pauseToggle(page))
				expect(width, "the Pause toggle is round").toBeCloseTo(height, 0)
			}
		})
	}

	test("shows the name of another Theme above it under the mouse, and does not move (spec 008, AC2.3)", async ({
		page,
	}) => {
		await openPausedScene(page)
		await choose(page, "Day")

		for (const theme of ["Dusk", "Night"] as const) {
			await page.mouse.move(10, 10)
			const before = await boxOf(option(page, theme))
			await option(page, theme).hover()

			await expect(nameAbove(page, theme)).toBeInViewport({ ratio: 0.99 })
			expect(await boxOf(option(page, theme))).toEqual(before)
			const { y, height } = await boxOf(nameAbove(page, theme))
			expect(y + height).toBeLessThanOrEqual(before.y)
		}
	})

	const pill = (page: Page) => page.locator("[data-slot=theme-pill]")

	test("has its pill right behind the active Theme (spec 008, AC2.2)", async ({
		page,
	}) => {
		await openPausedScene(page)

		for (const theme of THEMES) {
			await choose(page, theme)
			const behind = await boxOf(pill(page))
			const active = await boxOf(option(page, theme))
			for (const side of ["x", "y", "width", "height"] as const) {
				expect
					.soft(behind[side], `${side}, ${theme}`)
					.toBeCloseTo(active[side], 0)
			}
		}
	})

	for (const { what, motion, slides } of [
		{
			what: "slides the pill to the new Theme while its name opens",
			motion: "no-preference",
			slides: true,
		},
		{
			what: "changes at once for those who ask for less motion",
			motion: "reduce",
			slides: false,
		},
	] as const) {
		test(`${what} (spec 008, AC2.4)`, async ({ page }) => {
			await page.emulateMedia({ reducedMotion: motion })
			await page.goto("/")
			await choose(page, "Day")
			await expect(page.getByRole("radio", { name: "Day" })).toBeChecked()

			const sliding = await page
				.getByRole("radiogroup")
				.evaluate(async (group) => {
					const [, , night] = group.querySelectorAll("label")
					night?.click()
					await new Promise((resolve) => setTimeout(resolve))
					return group
						.getAnimations({ subtree: true })
						.map((animation) =>
							animation instanceof CSSTransition
								? animation.transitionProperty
								: "",
						)
				})

			expect(sliding.includes("translate"), "the pill").toBe(slides)
			expect(sliding.includes("grid-template-columns"), "the name").toBe(slides)
		})
	}

	test("reacts on a large enough place for a finger, in each Theme (spec 008, AC4.2)", async ({
		page,
	}) => {
		await openPausedScene(page)

		for (const active of THEMES) {
			await choose(page, active)
			for (const theme of THEMES) {
				const { width, height } = await boxOf(option(page, theme))
				expect.soft(width, theme).toBeGreaterThanOrEqual(44)
				expect.soft(height, theme).toBeGreaterThanOrEqual(44)
			}
		}
	})

	test("lets the scene through, and is more solid under the mouse (spec 008, AC1.1, AC3.1)", async ({
		page,
	}) => {
		await openPausedScene(page)
		const shownThrough = async (theme: (typeof THEMES)[number]) => {
			await showBehind(page, "#000")
			const onBlack = brightness(await glassColour(option(page, theme)))
			await showBehind(page, "#fff")
			return brightness(await glassColour(option(page, theme))) - onBlack
		}

		for (const [active, other] of [
			["Day", "Dusk"],
			["Dusk", "Night"],
			["Night", "Day"],
		] as const) {
			await choose(page, active)
			expect.soft(await shownThrough(other), active).toBeGreaterThan(40)
			await option(page, other).hover()
			expect.soft(await shownThrough(other), active).toBeLessThan(2)
		}
	})

	test("can be read over any scene, in the three Themes (spec 008, AC4.1)", async ({
		page,
	}) => {
		await openPausedScene(page)

		for (const active of THEMES) {
			await choose(page, active)
			for (const behind of ["#000", "#fff"] as const) {
				await showBehind(page, behind)
				for (const theme of THEMES) {
					const contrasts = await measureContrasts(option(page, theme))
					expect(contrasts.length).toBeGreaterThan(20)
					expect
						.soft(contrasts[0], `${theme}, when ${active}, on ${behind}`)
						// Only the active one has a name to read, on its pill.
						.toBeGreaterThanOrEqual(theme === active ? WORDS : PICTURE)
				}
			}
		}
	})

	test("has a double ring with the keyboard focus, visible on any scene (spec 008, AC3.2)", async ({
		page,
	}) => {
		await openPausedScene(page)

		for (const theme of THEMES) {
			await choose(page, theme)
			await page.keyboard.press("Tab")
			await page.keyboard.press("Shift+Tab")
			await expect(page.getByRole("radio", { name: theme })).toBeFocused()

			// Above the option: a ring on its side can be over the next one.
			const { x, y, width } = await boxOf(option(page, theme))
			const inner = await colourAt(page, x + width / 2, y - 2)
			const outer = await colourAt(page, x + width / 2, y - 5)
			expect.soft(contrast(inner, outer), theme).toBeGreaterThan(9)
		}
	})
})

test.describe("Theme toggle, at the first visit on a computer", () => {
	test.use({
		viewport: { width: 1280, height: 720 },
		storageState: { cookies: [], origins: [] },
	})

	test("has room for a name under the hint (plan 008, D10)", async ({
		page,
	}) => {
		await openPausedScene(page)
		await choose(page, "Day")
		await option(page, "Night").hover()

		const name = option(page, "Night").getByText("Night", { exact: true })
		const above = await boxOf(name.last())
		const words = await boxOf(hint(page))
		expect(words.y + words.height).toBeLessThanOrEqual(above.y)
	})
})

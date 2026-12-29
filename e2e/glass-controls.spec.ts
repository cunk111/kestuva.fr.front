import { expect, type Locator, type Page, test } from "@playwright/test"
import { measureContrasts } from "./measure-contrast"

// Software WebGL compiles the shaders slowly on a CI runner.
const SCENE_TIMEOUT_MS = 30_000

const THEMES = ["Day", "Dusk", "Night"] as const

const hint = (page: Page) =>
	page.getByText(/near an edge .*to look around/).filter({ visible: true })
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
const showBehind = (page: Page, colour: "#000" | "#fff") =>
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
			for (const { name, control } of [
				{ name: "Pause toggle", control: pauseToggle(page) },
				{ name: "hint", control: hint(page) },
			]) {
				await showBehind(page, "#000")
				const onBlack = brightness(await glassColour(control))
				await showBehind(page, "#fff")
				const onWhite = brightness(await glassColour(control))

				const what = `${name}, ${theme}`
				expect.soft(onWhite - onBlack, what).toBeGreaterThan(40)
				if (theme === "Day") {
					expect.soft(onBlack, what).toBeGreaterThan(128)
				} else {
					expect.soft(onWhite, what).toBeLessThan(128)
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
				for (const { name, control } of [
					{ name: "Pause toggle", control: pauseToggle(page) },
					{ name: "hint", control: hint(page) },
				]) {
					const contrasts = await measureContrasts(control)
					expect(contrasts.length).toBeGreaterThan(20)
					expect
						.soft(contrasts[0], `${name}, ${theme}, on ${behind}`)
						.toBeGreaterThanOrEqual(4.5)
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

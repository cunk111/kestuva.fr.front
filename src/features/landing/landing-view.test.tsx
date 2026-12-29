// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LandingView } from "./landing-view"

// jsdom has no WebGL: a stand-in replaces the scene and lets the test say when it is ready.
const scene = vi.hoisted(() => ({
	onReady: () => {},
	onMove: () => {},
	fails: false,
}))
// What the device can do is tested in scene-support.test.ts.
const device = vi.hoisted(() => ({ canShowScene: true, isTall: false }))
vi.mock("./scene-support", () => ({
	canShowGraphicScene: () => device.canShowScene,
}))
// Neither does jsdom have a shape of screen: see use-tall-screen.test.tsx.
vi.mock("./use-tall-screen", () => ({ useTallScreen: () => device.isTall }))
vi.mock("./graphic-scene/graphic-scene", () => ({
	GraphicScene: (props: {
		theme?: string
		isPaused?: boolean
		steps?: number
		tilts?: number
		cloud?: object
		showsQuote?: boolean
		quoteSettings?: object
		onReady: () => void
		onMove?: () => void
	}) => {
		if (scene.fails) {
			throw new Error("The scene cannot start.")
		}
		scene.onReady = props.onReady
		scene.onMove = props.onMove ?? (() => {})
		return (
			<canvas
				data-testid="scene"
				data-theme={props.theme}
				data-paused={props.isPaused}
				data-steps={props.steps}
				data-tilts={props.tilts}
				data-quote={props.showsQuote}
				data-settings={JSON.stringify(props.quoteSettings)}
				data-cloud={JSON.stringify(props.cloud)}
			/>
		)
	},
}))

function openAt(now: string, timeZone: string) {
	vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) })
	const options = new Intl.DateTimeFormat().resolvedOptions()
	vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
		...options,
		timeZone,
	})
}

describe("LandingView", () => {
	afterEach(() => {
		cleanup()
		scene.fails = false
		device.canShowScene = true
		device.isTall = false
		localStorage.clear()
		vi.useRealTimers()
		vi.restoreAllMocks()
		vi.unstubAllEnvs()
	})

	it("shows only the spinner until the Graphic Scene is ready (AC4.1)", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")

		expect(screen.queryByRole("status", { name: "Loading" })).not.toBeNull()
		expect(screen.queryByRole("img")).toBeNull()
	})

	it("replaces the spinner with the described Graphic Scene (AC4.2, AC5.4)", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")

		act(() => scene.onReady())

		expect(screen.queryByRole("status")).toBeNull()
		expect(screen.queryByRole("img", { name: /island/i })).not.toBeNull()
	})

	it("shows the Quote over the scene of a tall screen, inside its description (spec 005, AC1.1, AC3.1)", async () => {
		device.isTall = true
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())

		expect(canvas.dataset.quote).toBe("false")
		const lines = ["NO MAN", "is an island", "— John Donne"]
		const described = screen.getByRole("img", { name: /island/i })
		expect(
			lines.filter((line) => described.textContent?.includes(line)),
		).toEqual(lines)
	})

	it("has the Quote in the scene of a wide screen, and not as text (spec 005, AC1.1, AC3.3)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())

		expect(screen.queryByText("NO MAN")).toBeNull()
		expect(canvas.dataset.quote).toBe("true")
	})

	it.each([
		{ theme: "Day", now: "2026-06-21T12:00:00+02:00", says: /by day/i },
		{ theme: "Dusk", now: "2026-06-21T22:10:00+02:00", says: /at dusk/i },
		{ theme: "Night", now: "2026-06-21T23:30:00+02:00", says: /at night/i },
	])(
		"opens in the $theme Theme and says so (AC2.1, AC2.2, AC2.9, AC5.4)",
		async ({ theme, now, says }) => {
			openAt(now, "Europe/Paris")
			render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())

			expect(canvas.dataset.theme).toBe(theme)
			expect(screen.queryByRole("img", { name: says })).not.toBeNull()
		},
	)

	it("keeps its Theme when the sun rises while it is open (AC2.5)", async () => {
		openAt("2026-06-21T23:30:00+02:00", "Europe/Paris")
		const { rerender } = render(<LandingView />)
		const canvas = await screen.findByTestId("scene")

		vi.setSystemTime(new Date("2026-06-22T12:00:00+02:00"))
		rerender(<LandingView />)

		expect(canvas.dataset.theme).toBe("Night")
	})

	it("switches from Day to Dusk with the Theme toggle, and checks Dusk (AC3.2, AC3.3)", async () => {
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())

		fireEvent.click(screen.getByRole("radio", { name: "Dusk" }))

		expect(canvas.dataset.theme).toBe("Dusk")
		expect(screen.queryByRole("img", { name: /at dusk/i })).not.toBeNull()
		expect(
			screen.getByRole("radio", { name: "Dusk", checked: true }),
		).not.toBeNull()
	})

	it("draws a cloud once, and keeps it when the Theme changes (spec 003, AC4.2)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())
		const { cloud } = canvas.dataset
		expect(cloud).toBeDefined()

		for (const name of ["Dusk", "Night", "Day"]) {
			fireEvent.click(screen.getByRole("radio", { name }))
			expect(canvas.dataset.cloud).toBe(cloud)
		}
	})

	it("draws another cloud at the next opening (spec 003, AC4.2)", async () => {
		render(<LandingView />)
		const { cloud } = (await screen.findByTestId("scene")).dataset
		cleanup()

		render(<LandingView />)
		expect((await screen.findByTestId("scene")).dataset.cloud).not.toBe(cloud)
	})

	it("pauses the Graphic Scene with the Pause toggle, then starts it again (AC5.6, AC5.7)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())
		const toggle = screen.getByRole("button", { name: "Pause animation" })
		expect(canvas.dataset.paused).toBe("false")

		fireEvent.click(toggle)
		expect(toggle.getAttribute("aria-pressed")).toBe("true")
		expect(canvas.dataset.paused).toBe("true")

		fireEvent.click(toggle)
		expect(toggle.getAttribute("aria-pressed")).toBe("false")
		expect(canvas.dataset.paused).toBe("false")
	})

	it("turns and tilts the view with the arrow keys, once there is a view to move (AC2.1, AC2.2)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		const press = (key: string) => {
			fireEvent.keyDown(document.body, { key })
			return [canvas.dataset.steps, canvas.dataset.tilts]
		}
		expect(press("ArrowRight")).toEqual(["0", "0"])

		act(() => scene.onReady())
		expect(press("ArrowRight")).toEqual(["1", "0"])
		expect(press("ArrowRight")).toEqual(["2", "0"])
		expect(press("ArrowLeft")).toEqual(["1", "0"])
		expect(press("ArrowUp")).toEqual(["1", "1"])
		expect(press("ArrowDown")).toEqual(["1", "0"])
	})

	it("is one stop of the Tab key, which announces the arrow keys, then the island (AC2.5, AC2.6)", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")
		expect(screen.queryByRole("application")).toBeNull()

		act(() => scene.onReady())

		const view = screen.queryByRole("application", { name: /arrow keys/i })
		expect(view?.tabIndex).toBe(0)
		expect(
			view?.contains(screen.getByRole("img", { name: /pirate island/i })),
		).toBe(true)
	})

	it("has no button to turn or tilt the view (spec 006, AC1.1)", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")
		act(() => scene.onReady())

		expect(screen.getAllByRole("button")).toEqual([
			screen.getByRole("button", { name: "Pause animation" }),
		])
	})

	describe("hint of the first visit", () => {
		const hint = () => screen.queryByText(/near an edge to look around/i)

		it("waits for the Graphic Scene (spec 006, AC3.6)", async () => {
			render(<LandingView />)
			await screen.findByTestId("scene")
			expect(hint()).toBeNull()

			act(() => scene.onReady())
			expect(hint()).not.toBeNull()
		})

		it.each([
			{ way: "a drag or a tap", move: () => scene.onMove() },
			{
				way: "an arrow key that turns it",
				move: () => fireEvent.keyDown(document.body, { key: "ArrowLeft" }),
			},
			{
				way: "an arrow key that tilts it",
				move: () => fireEvent.keyDown(document.body, { key: "ArrowUp" }),
			},
		])(
			"goes away as soon as $way moves the view (spec 006, AC3.6)",
			async ({ move }) => {
				render(<LandingView />)
				await screen.findByTestId("scene")
				act(() => scene.onReady())
				expect(hint()).not.toBeNull()

				act(() => {
					move()
				})

				expect(hint()).toBeNull()
			},
		)

		it("is not shown with the Fallback picture, which does not move", () => {
			device.canShowScene = false
			render(<LandingView />)

			expect(hint()).toBeNull()
		})
	})

	it("shows the Fallback picture, without spinner, on a device that cannot show the scene (AC4.3, AC4.4, AC5.4)", async () => {
		openAt("2026-06-21T23:30:00+02:00", "Europe/Paris")
		device.canShowScene = false
		render(<LandingView />)

		const picture = screen.queryByRole("img", { name: /at night/i })
		expect(picture?.getAttribute("src")).toBe("/fallback/night.webp")
		expect(screen.queryByRole("status")).toBeNull()
		expect(screen.queryByTestId("scene")).toBeNull()
	})

	it("shows the Fallback picture when the scene fails to start (AC4.3)", async () => {
		// React reports the error of the scene to the console as well.
		vi.spyOn(console, "error").mockImplementation(() => {})
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		scene.fails = true
		render(<LandingView />)

		const picture = await screen
			.findByRole("img", { name: /by day/i })
			.catch(() => null)
		expect(picture?.getAttribute("src")).toBe("/fallback/day.webp")
		expect(screen.queryByRole("status")).toBeNull()
	})

	it("has a Theme toggle for the Fallback picture, and no other control (AC4.6, AC5.11, AC6.10)", () => {
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		device.canShowScene = false
		render(<LandingView />)

		fireEvent.click(screen.getByRole("radio", { name: "Dusk" }))

		const picture = screen.queryByRole("img", { name: /at dusk/i })
		expect(picture?.getAttribute("src")).toBe("/fallback/dusk.webp")
		expect(screen.queryAllByRole("button")).toHaveLength(0)
	})

	it("shows the Quote over the Fallback picture of a tall screen, and leaves it to the description (spec 005, AC4.3)", () => {
		device.canShowScene = false
		device.isTall = true
		render(<LandingView />)

		const line = screen.queryByText("NO MAN")
		expect(line).not.toBeNull()
		expect(line?.closest("[aria-hidden=true]")).not.toBeNull()
	})

	it("has no text over the Fallback picture of a wide screen, which shows the Quote itself (spec 005, AC4.3)", () => {
		device.canShowScene = false
		render(<LandingView />)

		expect(screen.queryByRole("img", { name: /island/i })).not.toBeNull()
		expect(screen.queryByText("NO MAN")).toBeNull()
	})

	describe("panel of settings (plan 005, D5)", () => {
		async function openInDevelopment() {
			vi.stubEnv("NODE_ENV", "development")
			render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())
			return () => JSON.parse(canvas.dataset.settings ?? "{}")
		}
		const slide = (name: RegExp, value: string) => {
			const slider = screen.queryByRole("slider", { name })
			expect(slider).not.toBeNull()
			fireEvent.change(slider ?? document.body, { target: { value } })
		}

		it("gives the scene the value of a slider, and changes nothing else", async () => {
			const settings = await openInDevelopment()
			const chosen = settings()

			slide(/width of the words/i, "12")
			slide(/radius of the circle/i, "18")

			expect(settings()).toEqual({ ...chosen, width: 12, circleRadius: 18 })
		})

		it("shows the red ray on demand", async () => {
			const settings = await openInDevelopment()
			expect(settings().hasRay).toBe(false)

			const box = screen.queryByRole("checkbox", { name: /red ray/i })
			expect(box).not.toBeNull()
			fireEvent.click(box ?? document.body)

			expect(settings().hasRay).toBe(true)
		})

		it("keeps the words facing the camera on demand", async () => {
			const settings = await openInDevelopment()
			expect(settings()).toMatchObject({ facesCamera: false })

			const box = screen.queryByRole("checkbox", { name: /face the camera/i })
			expect(box).not.toBeNull()
			fireEvent.click(box ?? document.body)

			expect(settings()).toMatchObject({ facesCamera: true })
		})

		it("changes only the circle on a tall screen, where the words are text of the page", async () => {
			device.isTall = true
			const settings = await openInDevelopment()

			slide(/radius of the circle/i, "10")

			expect(settings().circleRadius).toBe(10)
			expect(screen.queryByRole("slider", { name: /words/i })).toBeNull()
			expect(screen.queryByRole("checkbox", { name: /camera/i })).toBeNull()
		})

		it("starts from the chosen values, which differ between a wide and a tall screen", async () => {
			const settings = await openInDevelopment()
			expect(settings()).toMatchObject({ circleRadius: 22, circleHeight: 8 })
			cleanup()

			device.isTall = true
			const tallSettings = await openInDevelopment()
			expect(tallSettings()).toMatchObject({
				circleRadius: 12,
				circleHeight: 7,
			})
		})

		it("is not on the page out of development", async () => {
			render(<LandingView />)
			await screen.findByTestId("scene")
			act(() => scene.onReady())

			expect(screen.queryAllByRole("slider")).toHaveLength(0)
		})
	})
})

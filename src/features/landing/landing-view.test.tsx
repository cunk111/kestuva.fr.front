// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LandingView } from "./landing-view"

// jsdom has no WebGL: a stand-in replaces the scene and lets the test say when it is ready.
const scene = vi.hoisted(() => ({
	onReady: () => {},
	move: (_framing: number) => {},
	fails: false,
}))
// What the device can do is tested in scene-support.test.ts.
const device = vi.hoisted(() => ({ canShowScene: true }))
vi.mock("./scene-support", () => ({
	canShowGraphicScene: () => device.canShowScene,
}))
vi.mock("./graphic-scene/graphic-scene", () => ({
	GraphicScene: (props: {
		theme?: string
		isPaused?: boolean
		steps?: number
		tilts?: number
		cloud?: object
		onReady: () => void
		isSigningIn: boolean
		onPortholeMove: (framing: number) => void
	}) => {
		if (scene.fails) {
			throw new Error("The scene cannot start.")
		}
		scene.onReady = props.onReady
		scene.move = props.onPortholeMove
		return (
			<canvas
				data-testid="scene"
				data-theme={props.theme}
				data-paused={props.isPaused}
				data-steps={props.steps}
				data-tilts={props.tilts}
				data-signing-in={props.isSigningIn}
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
		vi.useRealTimers()
		vi.restoreAllMocks()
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

	it("turns and tilts the view one step at a time with the arrow keys (AC6.4, spec 002 AC4.3)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		const press = (key: string, target: Element = document.body) => {
			fireEvent.keyDown(target, { key })
			return [canvas.dataset.steps, canvas.dataset.tilts]
		}
		expect(press("ArrowRight")).toEqual(["0", "0"])

		act(() => scene.onReady())
		expect(press("ArrowRight")).toEqual(["1", "0"])
		const view = screen.getByRole("application", { name: /arrow keys/i })
		expect(view.tabIndex).toBe(0)
		expect(press("ArrowRight", view)).toEqual(["2", "0"])
		expect(press("ArrowLeft", view)).toEqual(["1", "0"])
		expect(press("ArrowUp", view)).toEqual(["1", "1"])
		expect(press("ArrowDown", view)).toEqual(["1", "0"])
	})

	it("leaves the arrow keys to the other controls and to the browser", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())

		fireEvent.keyDown(screen.getByRole("radio", { name: "Dusk" }), {
			key: "ArrowRight",
		})
		fireEvent.keyDown(document.body, { key: "ArrowLeft", altKey: true })
		fireEvent.keyDown(document.body, { key: "ArrowUp", repeat: true })
		fireEvent.keyDown(screen.getByRole("button", { name: "Menu" }), {
			key: "ArrowDown",
		})

		expect([canvas.dataset.steps, canvas.dataset.tilts]).toEqual(["0", "0"])

		// The button of the menu only opens with the up and down arrows.
		fireEvent.keyDown(screen.getByRole("button", { name: "Menu" }), {
			key: "ArrowRight",
		})
		expect(canvas.dataset.steps).toBe("1")
	})

	it("has no button to turn or tilt the view", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")
		act(() => scene.onReady())

		expect(
			screen.queryAllByRole("button", { name: /turn|tilt/i }),
		).toHaveLength(0)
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

	it("has a Theme toggle and the menu for the Fallback picture, and no other control (AC4.6, AC5.11, AC6.10)", () => {
		openAt("2026-06-21T12:00:00+02:00", "Europe/Paris")
		device.canShowScene = false
		render(<LandingView />)

		fireEvent.click(screen.getByRole("radio", { name: "Dusk" }))

		const picture = screen.queryByRole("img", { name: /at dusk/i })
		expect(picture?.getAttribute("src")).toBe("/fallback/dusk.webp")
		expect(screen.getAllByRole("button")).toEqual([
			screen.getByRole("button", { name: "Menu" }),
		])
	})

	describe("sign-in", () => {
		async function chooseSignIn() {
			fireEvent.click(screen.getByRole("button", { name: "Menu" }))
			fireEvent.click(await screen.findByRole("menuitem", { name: "Sign in" }))
		}
		const form = () => screen.queryByRole("region", { name: "Come ashore" })
		const controls = () =>
			screen.getByRole("radiogroup", { hidden: true }).closest("[inert]")

		it("sends the view to the porthole, and shows the form once it is there", async () => {
			render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())

			await chooseSignIn()
			expect(canvas.dataset.signingIn).toBe("true")
			expect(controls()).not.toBeNull()
			expect(form()?.hasAttribute("inert")).toBe(true)

			act(() => scene.move(1))
			expect(form()?.hasAttribute("inert")).toBe(false)
			expect(document.activeElement?.textContent).toBe("Come ashore")
		})

		it("goes back to the island with Escape, even on the way", async () => {
			render(<LandingView />)
			const canvas = await screen.findByTestId("scene")
			act(() => scene.onReady())
			await chooseSignIn()
			act(() => scene.move(0.4))

			fireEvent.keyDown(window, { key: "Escape" })
			expect(canvas.dataset.signingIn).toBe("false")
			act(() => scene.move(0))

			expect(form()).toBeNull()
			expect(controls()).toBeNull()
		})

		it.each([{ canShowScene: true }, { canShowScene: false }])(
			"gives the focus back to the button of the menu (scene: $canShowScene)",
			async ({ canShowScene }) => {
				device.canShowScene = canShowScene
				render(<LandingView />)
				const menu = () => screen.getByRole("button", { name: "Menu" })
				if (canShowScene) {
					await screen.findByTestId("scene")
					act(() => scene.onReady())
				}
				// Nothing takes the focus when the page opens.
				expect(document.activeElement).toBe(document.body)
				await chooseSignIn()

				fireEvent.keyDown(window, { key: "Escape" })

				expect(document.activeElement).toBe(menu())
			},
		)

		it("opens at once over the Fallback picture", async () => {
			device.canShowScene = false
			render(<LandingView />)
			await chooseSignIn()

			expect(form()?.hasAttribute("inert")).toBe(false)
			fireEvent.click(
				screen.getByRole("button", { name: "Continue without signing in" }),
			)
			expect(form()).toBeNull()
		})
	})
})

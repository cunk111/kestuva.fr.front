// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LandingView } from "./landing-view"

// jsdom has no WebGL: a stand-in replaces the scene and lets the test say when it is ready.
const scene = vi.hoisted(() => ({ onReady: () => {} }))
vi.mock("./graphic-scene/graphic-scene", () => ({
	GraphicScene: (props: {
		theme?: string
		isPaused?: boolean
		steps?: number
		onReady: () => void
	}) => {
		scene.onReady = props.onReady
		return (
			<canvas
				data-testid="scene"
				data-theme={props.theme}
				data-paused={props.isPaused}
				data-steps={props.steps}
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

	it("turns the view one step at a time with the Rotation controls (AC6.4)", async () => {
		render(<LandingView />)
		const canvas = await screen.findByTestId("scene")
		act(() => scene.onReady())
		const press = (name: string) => {
			const button = screen.queryByRole("button", { name })
			expect(button).not.toBeNull()
			if (button !== null) {
				fireEvent.click(button)
			}
			return canvas.dataset.steps
		}

		expect(press("Turn view right")).toBe("1")
		expect(press("Turn view right")).toBe("2")
		expect(press("Turn view left")).toBe("1")
	})

	it("has no Rotation controls until there is a view to turn", async () => {
		render(<LandingView />)
		await screen.findByTestId("scene")
		const controls = () => screen.queryAllByRole("button", { name: /^turn/i })
		expect(controls()).toHaveLength(0)

		act(() => scene.onReady())
		expect(controls()).toHaveLength(2)
	})
})

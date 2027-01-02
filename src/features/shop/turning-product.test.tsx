// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react"
import { Activity } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import type { ChestSceneProps } from "./objects/chest-scene"
import type { SootSceneProps } from "./soot/soot-scene"
import { TurningProduct } from "./turning-product"

// jsdom has no WebGL: a stand-in replaces the scene, and lets the test say when it is drawn.
const scene = vi.hoisted(() => ({ onReady: () => {}, fails: false }))
vi.mock("./objects/chest-scene", () => ({
	ChestScene: ({ id, isPaused, onReady }: ChestSceneProps) => {
		if (scene.fails) {
			throw new Error("No WebGL")
		}
		scene.onReady = onReady
		return (
			<p data-testid="chest">{`${id} ${isPaused ? "stopped" : "moves"}`}</p>
		)
	},
}))
const soot = vi.hoisted(() => ({ onLeft: () => {}, fails: false }))
vi.mock("./soot/soot-scene", () => ({
	SootScene: ({ isPaused, onLeft }: SootSceneProps) => {
		if (soot.fails) {
			throw new Error("No WebGL")
		}
		soot.onLeft = onLeft
		return <p data-testid="soot">{isPaused ? "stopped" : "moves"}</p>
	},
}))
// What the device can do is tested in scene-support.test.ts.
const device = vi.hoisted(() => ({ canShowScene: true }))
vi.mock("@/features/low-poly/scene-support", () => ({
	canShowScene: () => device.canShowScene,
}))

const HOOK = {
	id: "spare-hook",
	pictureDescription: "A steel hook",
	availability: { kind: "in-stock" },
} as const

const CHEST = { ...HOOK, id: "empty-treasure-chest" }

// By its description, which is always the one of the Product (AC3.3).
const picture = () => screen.queryByRole("img", { name: "A steel hook" })
const source = () => picture()?.getAttribute("src")
const pauseToggle = () =>
	screen.queryByRole("button", { name: "Pause animation" })
// The scene comes in a file of its own, a moment later.
const settle = () => act(() => vi.dynamicImportSettled())

describe("TurningProduct", () => {
	beforeEach(() => {
		scene.fails = false
		soot.fails = false
		device.canShowScene = true
	})
	afterEach(() => {
		cleanup()
		vi.restoreAllMocks()
	})

	it("shows a closed Sea chest before the scene, which then takes its place (AC1.4, AC3.3)", async () => {
		render(<TurningProduct product={HOOK} />)
		expect(source()).toBe("/objects/sea-chest-closed.webp")
		expect(pauseToggle()).toBeNull()

		await settle()
		expect(screen.queryByTestId("chest")?.textContent).toBe("spare-hook moves")
		expect(picture()?.className).not.toContain("opacity-0")
		act(() => scene.onReady())

		// Still there for a screen reader, which hears the same description.
		expect(picture()?.className).toContain("opacity-0")
		expect(pauseToggle()).not.toBeNull()
	})

	it("lets the browser choose the Product at once for those who ask for less motion (AC1.5)", () => {
		const { container } = render(<TurningProduct product={HOOK} />)

		const source = container.querySelector("source")
		expect(source?.getAttribute("srcset")).toBe("/objects/spare-hook.webp")
		expect(source?.media).toContain("(prefers-reduced-motion: reduce)")
	})

	it("stops and starts again with the Pause toggle (AC3.2)", async () => {
		render(<TurningProduct product={HOOK} />)
		await settle()
		act(() => scene.onReady())

		fireEvent.click(screen.getByRole("button", { name: "Pause animation" }))
		expect(screen.queryByTestId("chest")?.textContent).toBe(
			"spare-hook stopped",
		)

		fireEvent.click(screen.getByRole("button", { name: "Pause animation" }))
		expect(screen.queryByTestId("chest")?.textContent).toBe("spare-hook moves")
	})

	it("shows the still picture of the Product when the device cannot show the scene (AC1.5)", async () => {
		device.canShowScene = false
		render(<TurningProduct product={HOOK} />)
		await settle()

		expect(source()).toBe("/objects/spare-hook.webp")
		expect(screen.queryByTestId("chest")).toBeNull()
		expect(pauseToggle()).toBeNull()
	})

	it("shows the still picture of the Product when the scene fails (AC1.5)", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {})
		scene.fails = true
		render(<TurningProduct product={HOOK} />)
		await settle()

		expect(source()).toBe("/objects/spare-hook.webp")
		expect(picture()?.className).not.toContain("opacity-0")
		expect(pauseToggle()).toBeNull()
	})

	it("shows the crate alone for a Product that has no object yet (AC1.5)", async () => {
		render(<TurningProduct product={{ ...HOOK, id: "something-new" }} />)
		await settle()

		expect(
			screen.queryByRole("img", { name: "A closed wooden crate" }),
		).not.toBeNull()
		expect(screen.queryByTestId("chest")).toBeNull()
		expect(pauseToggle()).toBeNull()
	})

	it("waits with the empty treasure chest itself, closed, on its own page (AC1.4, AC2.1)", async () => {
		render(<TurningProduct product={CHEST} />)
		expect(source()).toBe("/objects/empty-treasure-chest-closed.webp")

		await settle()
		expect(screen.queryByTestId("chest")?.textContent).toBe(
			"empty-treasure-chest moves",
		)
	})

	it("lets the Soot balls out of the empty treasure chest only, until the last has left (AC2.2, D4)", async () => {
		const { rerender } = render(<TurningProduct product={HOOK} />)
		await settle()
		expect(screen.queryByTestId("soot")).toBeNull()

		rerender(<TurningProduct product={CHEST} />)
		await settle()
		expect(screen.queryByTestId("soot")).not.toBeNull()

		act(() => soot.onLeft())
		expect(screen.queryByTestId("soot")).toBeNull()
		expect(screen.queryByTestId("chest")).not.toBeNull()
	})

	it("stops the chest and the Soot balls together (AC3.2)", async () => {
		render(<TurningProduct product={CHEST} />)
		await settle()
		act(() => scene.onReady())

		fireEvent.click(screen.getByRole("button", { name: "Pause animation" }))
		expect(screen.queryByTestId("soot")?.textContent).toBe("stopped")
		expect(screen.queryByTestId("chest")?.textContent).toContain("stopped")
	})

	it("opens the chest even when the Soot balls cannot be shown", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {})
		soot.fails = true
		render(<TurningProduct product={CHEST} />)
		await settle()

		expect(screen.queryByTestId("soot")).toBeNull()
		expect(screen.queryByTestId("chest")).not.toBeNull()
	})

	it("lets the scene go while another page is open, and starts from the closed Sea chest again (AC1.3)", async () => {
		const page = (mode: "visible" | "hidden") => (
			<Activity mode={mode}>
				<TurningProduct product={HOOK} />
			</Activity>
		)
		const { rerender } = render(page("visible"))
		await settle()
		act(() => scene.onReady())

		rerender(page("hidden"))
		await settle()
		expect(screen.queryByTestId("chest")).toBeNull()

		rerender(page("visible"))
		await settle()
		expect(screen.queryByTestId("chest")).not.toBeNull()
		expect(source()).toBe("/objects/sea-chest-closed.webp")
		expect(picture()?.className).not.toContain("opacity-0")
	})
})

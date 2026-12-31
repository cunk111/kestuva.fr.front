// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react"
import { Activity } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import type { TurningObjectProps } from "./objects/turning-object"
import { TurningProduct } from "./turning-product"

// jsdom has no WebGL: a stand-in replaces the object, and lets the test say when it is drawn.
const object = vi.hoisted(() => ({ onReady: () => {}, fails: false }))
vi.mock("./objects/turning-object", () => ({
	TurningObject: ({ id, isPaused, onReady }: TurningObjectProps) => {
		if (object.fails) {
			throw new Error("No WebGL")
		}
		object.onReady = onReady
		return (
			<p data-testid="object">{`${id} ${isPaused ? "stopped" : "turns"}`}</p>
		)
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

const picture = () => screen.queryByRole("img", { name: "A steel hook" })
const pauseToggle = () =>
	screen.queryByRole("button", { name: "Pause animation" })
// The object comes in a file of its own, a moment later.
const settle = () => act(() => vi.dynamicImportSettled())

describe("TurningProduct", () => {
	beforeEach(() => {
		object.fails = false
		device.canShowScene = true
	})
	afterEach(() => {
		cleanup()
		vi.restoreAllMocks()
	})

	it("shows the still picture before the object, which then takes its place (AC3.4, AC3.6)", async () => {
		render(<TurningProduct product={HOOK} />)
		expect(picture()).not.toBeNull()
		expect(pauseToggle()).toBeNull()

		await settle()
		expect(screen.queryByTestId("object")?.textContent).toBe("spare-hook turns")
		expect(picture()?.className).not.toContain("opacity-0")
		act(() => object.onReady())

		// Still there for a screen reader, which hears the same description.
		expect(picture()?.className).toContain("opacity-0")
		expect(pauseToggle()).not.toBeNull()
	})

	it("stops and starts again with the Pause toggle (AC3.4)", async () => {
		render(<TurningProduct product={HOOK} />)
		await settle()
		act(() => object.onReady())

		fireEvent.click(screen.getByRole("button", { name: "Pause animation" }))
		expect(screen.queryByTestId("object")?.textContent).toBe(
			"spare-hook stopped",
		)

		fireEvent.click(screen.getByRole("button", { name: "Pause animation" }))
		expect(screen.queryByTestId("object")?.textContent).toBe("spare-hook turns")
	})

	it("keeps the still picture when the device cannot show the object, or asks for less motion (AC3.5)", async () => {
		device.canShowScene = false
		render(<TurningProduct product={HOOK} />)
		await settle()

		expect(picture()).not.toBeNull()
		expect(screen.queryByTestId("object")).toBeNull()
		expect(pauseToggle()).toBeNull()
	})

	it("keeps the still picture when the object fails (AC3.5)", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {})
		object.fails = true
		render(<TurningProduct product={HOOK} />)
		await settle()

		expect(picture()?.className).not.toContain("opacity-0")
		expect(pauseToggle()).toBeNull()
	})

	it("shows the crate alone for a Product that has no object yet (AC3.5, D20)", async () => {
		render(<TurningProduct product={{ ...HOOK, id: "something-new" }} />)
		await settle()

		expect(
			screen.queryByRole("img", { name: "A closed wooden crate" }),
		).not.toBeNull()
		expect(screen.queryByTestId("object")).toBeNull()
		expect(pauseToggle()).toBeNull()
	})

	it("lets the object go while another page is open, and starts from the picture again", async () => {
		const page = (mode: "visible" | "hidden") => (
			<Activity mode={mode}>
				<TurningProduct product={HOOK} />
			</Activity>
		)
		const { rerender } = render(page("visible"))
		await settle()
		act(() => object.onReady())

		rerender(page("hidden"))
		await settle()
		expect(screen.queryByTestId("object")).toBeNull()

		rerender(page("visible"))
		await settle()
		expect(screen.queryByTestId("object")).not.toBeNull()
		expect(picture()?.className).not.toContain("opacity-0")
	})
})

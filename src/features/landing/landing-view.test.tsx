// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LandingView } from "./landing-view"

// jsdom has no WebGL: a stand-in replaces the scene and lets the test say when it is ready.
const scene = vi.hoisted(() => ({ onReady: () => {} }))
vi.mock("./graphic-scene/graphic-scene", () => ({
	GraphicScene: ({ onReady }: { onReady: () => void }) => {
		scene.onReady = onReady
		return <canvas data-testid="scene" />
	},
}))

describe("LandingView", () => {
	afterEach(cleanup)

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
})

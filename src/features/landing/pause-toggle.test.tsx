// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import { PauseToggle } from "./pause-toggle"

const pressed = () =>
	screen
		.queryByRole("button", { name: "Pause animation" })
		?.getAttribute("aria-pressed")

describe("PauseToggle", () => {
	afterEach(cleanup)

	it("tells whether the Graphic Scene is paused (AC5.8)", () => {
		const { rerender } = render(
			<PauseToggle isPaused={false} onPausedChange={() => {}} />,
		)
		expect(pressed()).toBe("false")

		rerender(<PauseToggle isPaused onPausedChange={() => {}} />)
		expect(pressed()).toBe("true")
	})

	it.each([
		{ isPaused: false, asks: "to pause (AC5.6)" },
		{ isPaused: true, asks: "to move again (AC5.7)" },
	])("asks $asks", ({ isPaused }) => {
		const onPausedChange = vi.fn()
		render(<PauseToggle isPaused={isPaused} onPausedChange={onPausedChange} />)

		fireEvent.click(screen.getByRole("button", { name: "Pause animation" }))

		expect(onPausedChange).toHaveBeenCalledTimes(1)
		expect(onPausedChange.mock.calls[0]?.[0]).toBe(!isPaused)
	})
})

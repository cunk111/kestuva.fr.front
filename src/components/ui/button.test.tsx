// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Button } from "./button"

describe("Button", () => {
	afterEach(cleanup)

	it("does nothing when it cannot be used (spec 008, AC3.3)", () => {
		const onClick = vi.fn()
		const { rerender } = render(<Button onClick={onClick}>Sign in</Button>)
		fireEvent.click(screen.getByRole("button"))
		expect(onClick).toHaveBeenCalledTimes(1)

		rerender(
			<Button onClick={onClick} disabled>
				Sign in
			</Button>,
		)
		fireEvent.click(screen.getByRole("button"))
		expect(onClick).toHaveBeenCalledTimes(1)
	})
})

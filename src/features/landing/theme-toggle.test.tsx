// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import { ThemeToggle } from "./theme-toggle"

describe("ThemeToggle", () => {
	afterEach(cleanup)

	it("is a radio group labelled Theme, with Day, Dusk and Night (AC3.3, AC5.3)", () => {
		render(<ThemeToggle theme="Day" onThemeChange={() => {}} />)

		const group = screen.getByRole("radiogroup", { name: "Theme" })
		expect(screen.getAllByRole("radio")).toHaveLength(3)
		for (const name of ["Day", "Dusk", "Night"]) {
			expect(group.contains(screen.getByRole("radio", { name }))).toBe(true)
		}
	})

	it.each(["Day", "Dusk", "Night"] as const)(
		"checks %s, and only it, when it is the Theme (AC3.3)",
		(theme) => {
			render(<ThemeToggle theme={theme} onThemeChange={() => {}} />)

			expect(
				screen
					.getByRole("radio", { checked: true })
					.getAttribute("aria-checked"),
			).toBe("true")
			expect(
				screen.getByRole("radio", { name: theme, checked: true }),
			).not.toBeNull()
		},
	)

	it("asks for the chosen Theme in one action (AC3.2)", () => {
		const onThemeChange = vi.fn()
		render(<ThemeToggle theme="Day" onThemeChange={onThemeChange} />)

		fireEvent.click(screen.getByRole("radio", { name: "Night" }))

		expect(onThemeChange).toHaveBeenCalledTimes(1)
		expect(onThemeChange).toHaveBeenCalledWith("Night")
	})
})

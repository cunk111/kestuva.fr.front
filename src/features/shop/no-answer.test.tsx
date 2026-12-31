// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react"
import { startTransition, use, useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import { NoAnswer } from "./no-answer"

const router = vi.hoisted(() => ({ refresh: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))

const server = { answer: () => {} }

// Like the router: a new page that is not there yet.
function Page() {
	const [page, setPage] = useState<Promise<void>>()
	router.refresh.mockImplementation(() =>
		startTransition(() =>
			setPage(
				new Promise((resolve) => {
					server.answer = resolve
				}),
			),
		),
	)
	if (page !== undefined) {
		use(page)
	}
	return <NoAnswer />
}

describe("NoAnswer", () => {
	afterEach(() => {
		cleanup()
		router.refresh.mockReset()
	})

	it("says that the Shop does not answer, and asks for the page again (AC2.4)", () => {
		render(<NoAnswer />)
		expect(screen.getByRole("alert").textContent).toBe(
			"The Shop is not answering.",
		)

		fireEvent.click(screen.getByRole("button", { name: "Try again" }))

		expect(router.refresh).toHaveBeenCalledOnce()
	})

	it("waits for the new page, and says so, before it can be asked again (AC2.4)", async () => {
		render(<Page />)

		await act(async () => {
			fireEvent.click(screen.getByRole("button"))
		})
		expect(screen.getByRole("button").textContent).toBe("Trying again…")
		fireEvent.click(screen.getByRole("button"))
		expect(router.refresh).toHaveBeenCalledOnce()

		await act(async () => server.answer())
		expect(screen.getByRole("button").textContent).toBe("Try again")
	})
})

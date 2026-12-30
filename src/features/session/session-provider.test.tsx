// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SessionProvider, useSession } from "./session-provider"

const answers: ((body: unknown) => Promise<void>)[] = []
const fetch = vi.fn<(request: Request) => Promise<Response>>(
	() =>
		new Promise((resolve) => {
			answers.push((body) => act(async () => resolve(Response.json(body))))
		}),
)

function Name() {
	const { user, setUser } = useSession()
	return (
		<>
			<p>{user === undefined ? "Not known yet" : (user?.name ?? "Visitor")}</p>
			<button type="button" onClick={() => setUser({ name: "Friday" })}>
				Sign in
			</button>
		</>
	)
}

const open = () =>
	render(
		<SessionProvider>
			<Name />
		</SessionProvider>,
	)

function comeBack(persisted: boolean) {
	const event = new Event("pageshow")
	Object.assign(event, { persisted })
	act(() => {
		window.dispatchEvent(event)
	})
}

describe("Session", () => {
	beforeEach(() => {
		answers.length = 0
		fetch.mockClear()
		vi.stubGlobal("fetch", fetch)
	})
	afterEach(() => {
		cleanup()
		vi.unstubAllGlobals()
	})

	it("asks the site who is there when the page opens (AC1.5)", async () => {
		open()
		expect(screen.getByText("Not known yet")).toBeDefined()

		await answers[0]?.({ user: { name: "Robinson Crusoe" } })

		expect(await screen.findByText("Robinson Crusoe")).toBeDefined()
		expect(fetch).toHaveBeenCalledOnce()
		expect(fetch.mock.calls[0]?.[0].url).toBe(
			`${window.location.origin}/api/session`,
		)
	})

	it("asks again when the browser brings the page back from its memory (plan 009, D7)", async () => {
		open()
		await answers[0]?.({ user: { name: "Robinson Crusoe" } })
		await screen.findByText("Robinson Crusoe")

		comeBack(true)

		// The name must not stay on the screen of somebody who has signed out since.
		expect(screen.getByText("Not known yet")).toBeDefined()
		await answers[1]?.({ user: null })
		expect(await screen.findByText("Visitor")).toBeDefined()
	})

	it("does not ask twice when the page opens", () => {
		open()

		// Browsers send this event for a new page too.
		comeBack(false)

		expect(fetch).toHaveBeenCalledOnce()
	})

	it("ignores an old answer that arrives after a new one", async () => {
		open()
		comeBack(true)

		await answers[1]?.({ user: null })
		await screen.findByText("Visitor")
		await answers[0]?.({ user: { name: "Robinson Crusoe" } })

		expect(screen.getByText("Visitor")).toBeDefined()
	})

	it("keeps the User who signs in before the first answer (AC1.1)", async () => {
		open()

		fireEvent.click(screen.getByRole("button"))
		expect(screen.getByText("Friday")).toBeDefined()
		await answers[0]?.({ user: null })

		expect(screen.getByText("Friday")).toBeDefined()
	})

	it("stops asking once it is gone", () => {
		open().unmount()

		comeBack(true)

		expect(fetch).toHaveBeenCalledOnce()
	})
})

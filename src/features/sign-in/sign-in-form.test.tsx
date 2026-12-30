// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen } from "@testing-library/react"
import { NextIntlClientProvider } from "next-intl"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render } from "@/i18n/testing/render"
import { SignInForm } from "./sign-in-form"

const field = (name: "Email" | "Password") =>
	screen.queryByLabelText<HTMLInputElement>(name)
const button = (name: string) => screen.queryByRole("button", { name })

function press(name: string) {
	const found = button(name)
	expect(found, name).not.toBeNull()
	found?.click()
}

function type(name: "Email" | "Password", value: string) {
	const found = field(name)
	expect(found, name).not.toBeNull()
	if (found !== null) {
		fireEvent.change(found, { target: { value } })
	}
}

// What a screen reader says after the name of the field.
function messageOf(name: "Email" | "Password") {
	const id = field(name)?.getAttribute("aria-describedby")
	return id ? document.getElementById(id)?.textContent : undefined
}

const fetch = vi.fn<(request: Request) => Promise<Response>>()
const onSignedIn = vi.fn()

async function open(onLeave = vi.fn()) {
	render(<SignInForm onSignedIn={onSignedIn} onLeave={onLeave} />)
	return onLeave
}

function fillIn() {
	type("Email", "ada@example.com")
	type("Password", "open sesame")
}

// The site answers when the test says so.
function holdAnswer() {
	const { promise, resolve } = Promise.withResolvers<Response>()
	fetch.mockReturnValueOnce(promise)
	return (body: unknown, status = 200) =>
		act(async () => resolve(Response.json(body, { status })))
}

async function holdAnswerAndPress() {
	const answer = holdAnswer()
	press("Sign in")
	await answer({ error: "wrong-credentials" }, 401)
}

describe("SignInForm", () => {
	beforeEach(() => {
		fetch.mockReset()
		onSignedIn.mockReset()
		vi.stubGlobal("fetch", fetch)
	})
	afterEach(() => {
		cleanup()
		vi.unstubAllGlobals()
	})

	it("says next to each empty field what to enter, and stays open (AC3.2)", async () => {
		const onLeave = await open()
		expect(messageOf("Email")).toBeUndefined()

		press("Sign in")

		expect(await screen.findByText("Enter your email address.")).not.toBeNull()
		expect(messageOf("Email")).toBe("Enter your email address.")
		expect(messageOf("Password")).toBe("Enter your password.")
		expect(field("Email")?.getAttribute("aria-invalid")).toBe("true")
		expect(document.activeElement).toBe(field("Email"))
		expect(onLeave).not.toHaveBeenCalled()
		expect(fetch).not.toHaveBeenCalled()
	})

	it("speaks only of the empty field, and takes the Visitor there (AC3.2)", async () => {
		await open()
		type("Email", "ada@example.com")

		press("Sign in")

		expect(await screen.findByText("Enter your password.")).not.toBeNull()
		expect(messageOf("Email")).toBeUndefined()
		expect(document.activeElement).toBe(field("Password"))
		expect(field("Email")?.value).toBe("ada@example.com")
	})

	it("takes a message away as soon as something is typed (AC3.2)", async () => {
		await open()
		press("Sign in")
		await screen.findByText("Enter your email address.")

		type("Email", "a")

		expect(messageOf("Email")).toBeUndefined()
		expect(messageOf("Password")).toBe("Enter your password.")
	})

	it("shows the password on demand, until it is hidden again (AC3.3)", async () => {
		await open()
		type("Password", "open sesame")
		expect(field("Password")?.type).toBe("password")

		press("Show password")
		expect(await screen.findByText("Hide")).not.toBeNull()
		expect(field("Password")?.type).toBe("text")

		press("Hide password")
		expect(await screen.findByText("Show")).not.toBeNull()
		expect(field("Password")?.type).toBe("password")
		expect(field("Password")?.value).toBe("open sesame")
	})

	it("lets the Visitor go on without signing in (AC3.1)", async () => {
		const onLeave = await open()

		press("Not now")

		expect(onLeave).toHaveBeenCalledTimes(1)
	})

	it("tells the password manager what each field is for (WCAG 1.3.5)", async () => {
		await open()

		expect(field("Email")?.autocomplete).toBe("username")
		expect(field("Password")?.autocomplete).toBe("current-password")
	})

	it("says that the email or the password is wrong, and keeps the email (AC1.2)", async () => {
		const answer = holdAnswer()
		await open()
		fillIn()

		button("Sign in")?.focus()
		press("Sign in")
		await answer({ error: "wrong-credentials" }, 401)

		const alert = await screen.findByRole("alert")
		expect(alert.textContent).toBe("The email or the password is wrong.")
		expect(field("Email")?.value).toBe("ada@example.com")
		expect(onSignedIn).not.toHaveBeenCalled()
		// The Visitor goes on from where they were (AC5.1).
		expect(document.activeElement).toBe(button("Sign in"))
	})

	it("signs the User in with what was typed (AC1.1)", async () => {
		const answer = holdAnswer()
		await open()
		fillIn()

		press("Sign in")
		await answer({ user: { name: "Ada" } })

		await vi.waitFor(() =>
			expect(onSignedIn.mock.calls).toEqual([[{ name: "Ada" }]]),
		)
		expect(await fetch.mock.calls[0]?.[0].json()).toEqual({
			email: "ada@example.com",
			password: "open sesame",
		})
	})

	it("shows that it is waiting, and sends nothing more on a second press (AC1.3)", async () => {
		const answer = holdAnswer()
		await open()
		fillIn()

		// Both before the page is drawn again.
		act(() => {
			press("Sign in")
			press("Sign in")
		})

		const waiting = await screen.findByRole("button", { name: "Signing in…" })
		expect(waiting.getAttribute("aria-disabled")).toBe("true")
		fireEvent.click(waiting)
		expect(fetch).toHaveBeenCalledTimes(1)

		await answer({ error: "wrong-credentials" }, 401)
		expect(await screen.findByRole("button", { name: "Sign in" })).toBeDefined()
		holdAnswer()
		press("Sign in")
		await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
	})

	it.each([
		["5 minutes", "300"],
		["1 minute", "20"],
	])(
		"says to wait %s after too many attempts (AC4.1)",
		async (time, seconds) => {
			fetch.mockResolvedValue(
				Response.json(
					{ error: "too-many-attempts" },
					{ status: 429, headers: { "retry-after": seconds } },
				),
			)
			await open()
			fillIn()

			press("Sign in")

			expect(
				await screen.findByText(`Too many attempts. Try again in ${time}.`),
			).toBeDefined()
		},
	)

	it("says that the site is not answering, and keeps what was typed (AC1.4)", async () => {
		fetch.mockRejectedValue(new TypeError("fetch failed"))
		await open()
		fillIn()

		press("Sign in")

		expect(
			await screen.findByText(
				"The site is not answering. Try again in a moment.",
			),
		).toBeDefined()
		expect(field("Email")?.value).toBe("ada@example.com")
		expect(field("Password")?.value).toBe("open sesame")
	})

	it("takes the message away while it asks again, so that the same one is announced again (AC5.1)", async () => {
		await open()
		fillIn()
		await holdAnswerAndPress()
		expect(await screen.findByText(/is wrong/)).toBeDefined()

		holdAnswer()
		press("Sign in")

		await vi.waitFor(() =>
			expect(screen.getByRole("alert").textContent).toBe(""),
		)
	})

	it("offers the Demo User before the fields (AC2.1)", async () => {
		await open()
		const demoUser = button("Use the Demo User")
		const email = field("Email")

		expect(
			email !== null &&
				demoUser?.compareDocumentPosition(email) ===
					Node.DOCUMENT_POSITION_FOLLOWING,
		).toBe(true)
	})

	it("fills in the form with the Demo User, who only has to send it (AC2.1, AC2.2)", async () => {
		await open()
		press("Sign in")
		await screen.findByText("Enter your email address.")
		const answer = holdAnswer()

		press("Use the Demo User")
		await answer({
			email: "demo@example.com",
			password: "a-fictional-password",
		})

		await vi.waitFor(() =>
			expect(field("Email")?.value).toBe("demo@example.com"),
		)
		expect(field("Password")?.value).toBe("a-fictional-password")
		expect(field("Password")?.type).toBe("password")
		expect(messageOf("Email")).toBeUndefined()
		expect(messageOf("Password")).toBeUndefined()
		expect(document.activeElement).toBe(button("Sign in"))
		expect(onSignedIn).not.toHaveBeenCalled()
	})

	it("says that the site is not answering when the Demo User cannot be had, and keeps what was typed (AC1.4)", async () => {
		fetch.mockResolvedValue(new Response("", { status: 500 }))
		await open()
		fillIn()

		press("Use the Demo User")

		expect(await screen.findByText(/^The site is not answering/)).toBeDefined()
		expect(field("Email")?.value).toBe("ada@example.com")
	})

	it("lets the Visitor paste a password (AC5.2)", async () => {
		await open()
		const password = field("Password")
		expect(password).not.toBeNull()

		// false when something has prevented it.
		expect(password !== null && fireEvent.paste(password)).toBe(true)
	})

	it("takes its texts from the file it is given (ADR 0009)", () => {
		// As read from the file of another language, with the texts of this test only.
		const messages = JSON.parse(
			'{"SignIn":{"email":"Adresse","password":"Mot de passe","leave":"Non"}}',
		)
		render(
			<NextIntlClientProvider
				locale="en"
				messages={messages}
				onError={() => {}}
			>
				<SignInForm onSignedIn={onSignedIn} onLeave={vi.fn()} />
			</NextIntlClientProvider>,
		)

		const labels = [...document.querySelectorAll("label")]
		expect(labels.map((label) => label.textContent)).toEqual([
			"Adresse",
			"Mot de passe",
		])
		expect(button("Non")).not.toBeNull()
	})
})

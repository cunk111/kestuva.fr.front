// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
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

async function open(onLeave = vi.fn()) {
	render(<SignInForm onLeave={onLeave} />)
	return onLeave
}

describe("SignInForm", () => {
	afterEach(cleanup)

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
})

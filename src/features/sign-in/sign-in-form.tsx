"use client"

import { type FormEvent, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { TextField } from "@/components/ui/text-field"
import type { User } from "@/features/session/who-is-there"

type SignInFormProps = {
	onSignedIn: (user: User) => void
	onLeave: () => void
}

// It only says what is missing: sending it comes with 009-T9.
export function SignInForm({ onLeave }: SignInFormProps) {
	const email = useRef<HTMLInputElement>(null)
	const password = useRef<HTMLInputElement>(null)
	const [isEmailMissing, setIsEmailMissing] = useState(false)
	const [isPasswordMissing, setIsPasswordMissing] = useState(false)
	const [isPasswordShown, setIsPasswordShown] = useState(false)

	function submit(event: FormEvent) {
		event.preventDefault()
		const empty = [email, password].filter(
			({ current }) => current?.value === "",
		)
		setIsEmailMissing(empty.includes(email))
		setIsPasswordMissing(empty.includes(password))
		// A screen reader then reads the field with its message, and the Visitor can type at once.
		empty[0]?.current?.focus()
	}

	return (
		// The messages are ours: those of the browser have another look, and show one field at a time.
		<form noValidate onSubmit={submit} className="flex flex-col gap-5">
			<TextField
				ref={email}
				label="Email"
				name="email"
				type="email"
				autoComplete="username"
				message={isEmailMissing ? "Enter your email address." : undefined}
				onChange={() => setIsEmailMissing(false)}
			/>
			<TextField
				ref={password}
				label="Password"
				name="password"
				type={isPasswordShown ? "text" : "password"}
				autoComplete="current-password"
				// Once shown, it is a text like any other for the browser, which would correct it.
				autoCapitalize="none"
				spellCheck={false}
				message={isPasswordMissing ? "Enter your password." : undefined}
				onChange={() => setIsPasswordMissing(false)}
				className="pr-20"
			>
				<button
					type="button"
					aria-label={isPasswordShown ? "Hide password" : "Show password"}
					onClick={() => setIsPasswordShown((isShown) => !isShown)}
					className="absolute top-1 right-1 h-11 min-w-11 cursor-pointer rounded-full px-4 font-semibold text-[0.9375rem] hover:bg-glass-solid focus-visible:outline-3 focus-visible:outline-glass-ink focus-visible:outline-solid"
				>
					{isPasswordShown ? "Hide" : "Show"}
				</button>
			</TextField>
			<div className="mt-1 flex flex-wrap gap-3">
				<Button type="submit" className="grow">
					Sign in
				</Button>
				<Button variant="secondary" onClick={onLeave}>
					Not now
				</Button>
			</div>
		</form>
	)
}

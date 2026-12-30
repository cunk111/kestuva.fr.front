"use client"

import { useTranslations } from "next-intl"
import { type FormEvent, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Message } from "@/components/ui/message"
import { TextField } from "@/components/ui/text-field"
import type { User } from "@/features/session/who-is-there"
import type { Translator } from "@/i18n/translator"
import { createSiteClient } from "@/lib/back-client"
import { askForDemoUser, askToSignIn, type Refusal } from "./ask-to-sign-in"

type SignInFormProps = {
	onSignedIn: (user: User) => void
	onLeave: () => void
}

function describeRefusal(t: Translator<"SignIn">, refusal: Refusal): string {
	switch (refusal.reason) {
		case "wrong-credentials":
			return t("wrongCredentials")
		case "too-many-attempts":
			return t("tooManyAttempts", { minutes: refusal.minutes })
		case "no-answer":
			return t("noAnswer")
	}
}

export function SignInForm({ onSignedIn, onLeave }: SignInFormProps) {
	const t = useTranslations("SignIn")
	const email = useRef<HTMLInputElement>(null)
	const password = useRef<HTMLInputElement>(null)
	const signInButton = useRef<HTMLButtonElement>(null)
	const [isEmailMissing, setIsEmailMissing] = useState(false)
	const [isPasswordMissing, setIsPasswordMissing] = useState(false)
	const [isPasswordShown, setIsPasswordShown] = useState(false)
	const [refusal, setRefusal] = useState<Refusal>()
	const [isWaiting, setIsWaiting] = useState(false)
	// Known at once, unlike the state above: two presses can come before the page is drawn again (AC1.3).
	const isAsking = useRef(false)

	async function waitFor(question: () => Promise<void>) {
		if (isAsking.current) {
			return
		}
		isAsking.current = true
		// The same message twice is read twice only if it goes away in between.
		setRefusal(undefined)
		await question()
		isAsking.current = false
	}

	function submit(event: FormEvent) {
		event.preventDefault()
		const empty = [email, password].filter(
			({ current }) => current?.value === "",
		)
		setIsEmailMissing(empty.includes(email))
		setIsPasswordMissing(empty.includes(password))
		// A screen reader then reads the field with its message, and the Visitor can type at once.
		empty[0]?.current?.focus()
		if (empty.length > 0) {
			return
		}
		waitFor(async () => {
			setIsWaiting(true)
			const answer = await askToSignIn(createSiteClient(), {
				email: email.current?.value ?? "",
				password: password.current?.value ?? "",
			})
			setIsWaiting(false)
			if (answer.ok) {
				onSignedIn(answer.value)
			} else {
				setRefusal(answer.error)
			}
		})
	}

	const fillInDemoUser = () =>
		waitFor(async () => {
			const demoUser = await askForDemoUser(createSiteClient())
			if (demoUser === null) {
				setRefusal({ reason: "no-answer" })
				return
			}
			for (const [field, value] of [
				[email, demoUser.email],
				[password, demoUser.password],
			] as const) {
				if (field.current !== null) {
					field.current.value = value
				}
			}
			setIsEmailMissing(false)
			setIsPasswordMissing(false)
			// All that is left to do (AC2.2).
			signInButton.current?.focus()
		})

	return (
		// The messages are ours: those of the browser have another look, and show one field at a time.
		<form noValidate onSubmit={submit} className="flex flex-col gap-5">
			{/* First, for those who only want to try the site: they have nothing to type (US2). */}
			<Button variant="secondary" onClick={fillInDemoUser} className="gap-2">
				{/* A computer mouse, seen from above. The wheel fills the opening at the top without touching it. */}
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.75"
					strokeLinecap="round"
					strokeLinejoin="round"
					aria-hidden="true"
					className="size-6 shrink-0"
				>
					<path d="M9 2.7A7 7 0 0 0 5 9v6a7 7 0 0 0 14 0V9a7 7 0 0 0-4-6.3M12 2v7" />
				</svg>
				{t("useDemoUser")}
			</Button>
			<TextField
				ref={email}
				label={t("email")}
				name="email"
				type="email"
				autoComplete="username"
				message={isEmailMissing ? t("emailMissing") : undefined}
				onChange={() => setIsEmailMissing(false)}
			/>
			<TextField
				ref={password}
				label={t("password")}
				name="password"
				type={isPasswordShown ? "text" : "password"}
				autoComplete="current-password"
				// Once shown, it is a text like any other for the browser, which would correct it.
				autoCapitalize="none"
				spellCheck={false}
				message={isPasswordMissing ? t("passwordMissing") : undefined}
				onChange={() => setIsPasswordMissing(false)}
				className="pr-20"
			>
				<button
					type="button"
					aria-label={t(isPasswordShown ? "hidePassword" : "showPassword")}
					onClick={() => setIsPasswordShown((isShown) => !isShown)}
					className="absolute top-1 right-1 h-11 min-w-11 cursor-pointer rounded-full px-4 font-semibold text-[0.9375rem] hover:bg-glass-solid focus-visible:outline-3 focus-visible:outline-glass-ink focus-visible:outline-solid"
				>
					{t(isPasswordShown ? "hide" : "show")}
				</button>
			</TextField>
			<div className="mt-1 flex flex-wrap gap-3">
				{/* Always there, even empty: screen readers announce what changes in it (AC5.1). */}
				<div role="alert" className="basis-full empty:-mb-3">
					{refusal !== undefined && (
						<Message>{describeRefusal(t, refusal)}</Message>
					)}
				</div>
				<Button
					ref={signInButton}
					type="submit"
					// Not disabled: it would lose the focus (AC5.1).
					aria-disabled={isWaiting}
					className="grow aria-disabled:cursor-progress"
				>
					{isWaiting ? (
						<>
							<span
								aria-hidden="true"
								className="mr-2.5 size-4.5 animate-spin rounded-full border-[2.5px] border-current border-t-transparent motion-reduce:animate-none"
							/>
							{t("signingIn")}
						</>
					) : (
						t("signIn")
					)}
				</Button>
				<Button variant="secondary" onClick={onLeave}>
					{t("leave")}
				</Button>
			</div>
		</form>
	)
}

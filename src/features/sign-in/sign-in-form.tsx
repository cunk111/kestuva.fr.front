"use client"

import { type FormEvent, useState } from "react"
import styles from "./porthole-sign-in.module.css"

type Missing = { email: boolean; password: boolean }

type SignInFormProps = {
	onLeave: () => void
}

// Trial: the form checks that it is filled in, but nothing is sent anywhere.
export function SignInForm({ onLeave }: SignInFormProps) {
	const [isPasswordShown, setIsPasswordShown] = useState(false)
	const [missing, setMissing] = useState<Missing>()

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		const values = new FormData(event.currentTarget)
		setMissing({
			email: values.get("email") === "",
			password: values.get("password") === "",
		})
	}

	const isFilledIn =
		missing !== undefined && !missing.email && !missing.password
	return (
		<form noValidate onSubmit={submit} className={styles.form}>
			<div className={styles.field}>
				<label htmlFor="email">Email</label>
				<input
					id="email"
					name="email"
					type="email"
					autoComplete="username"
					aria-invalid={missing?.email}
					aria-describedby="email-error"
					className={styles.input}
				/>
				{missing?.email && (
					<span id="email-error" role="alert" className={styles.error}>
						Enter your email address.
					</span>
				)}
			</div>
			<div className={styles.field}>
				<label htmlFor="password">Password</label>
				<div className={styles.password}>
					<input
						id="password"
						name="password"
						type={isPasswordShown ? "text" : "password"}
						autoComplete="current-password"
						aria-invalid={missing?.password}
						aria-describedby="password-error"
						className={styles.input}
					/>
					<button
						type="button"
						aria-label={isPasswordShown ? "Hide password" : "Show password"}
						onClick={() => setIsPasswordShown((isShown) => !isShown)}
						className={styles.show}
					>
						{isPasswordShown ? "Hide" : "Show"}
					</button>
				</div>
				{missing?.password && (
					<span id="password-error" role="alert" className={styles.error}>
						Enter your password.
					</span>
				)}
			</div>
			<button type="submit" className={styles.submit}>
				Sign in
			</button>
			{isFilledIn && (
				<span role="status">
					This is a trial: signing in does not work yet.
				</span>
			)}
			<button type="button" onClick={onLeave} className={styles.leave}>
				Continue without signing in
			</button>
		</form>
	)
}

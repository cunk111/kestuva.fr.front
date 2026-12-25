"use client"

import { useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"

type CloseSignInProps = {
	onClose: () => void
}

// Takes the place of the menu button, whose focus it takes over. Escape does the same.
export function CloseSignIn({ onClose }: CloseSignInProps) {
	const button = useRef<HTMLButtonElement>(null)

	useEffect(() => button.current?.focus(), [])

	useEffect(() => {
		function closeOnEscape(event: KeyboardEvent) {
			if (event.key === "Escape") {
				onClose()
			}
		}
		window.addEventListener("keydown", closeOnEscape)
		return () => window.removeEventListener("keydown", closeOnEscape)
	}, [onClose])

	return (
		<Button
			ref={button}
			aria-label="Back to the island"
			onClick={onClose}
			className="size-10 cursor-pointer rounded-xl bg-white p-0 text-slate-900 shadow-md hover:bg-slate-100 focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-slate-900 focus-visible:outline-solid focus-visible:-outline-offset-4"
		>
			<svg
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				aria-hidden="true"
			>
				<path d="M3 3l10 10M13 3L3 13" />
			</svg>
		</Button>
	)
}

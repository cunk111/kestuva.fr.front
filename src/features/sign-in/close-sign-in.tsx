"use client"

import { useTranslations } from "next-intl"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"

type CloseSignInProps = {
	onClose: () => void
}

// Escape does the same as the button, wherever the focus is.
export function CloseSignIn({ onClose }: CloseSignInProps) {
	const t = useTranslations("SignIn")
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
			variant="secondary"
			size="icon"
			aria-label={t("close")}
			onClick={onClose}
			className="absolute top-4 right-4"
		>
			<svg
				viewBox="0 0 16 16"
				fill="none"
				strokeLinecap="round"
				aria-hidden="true"
				className="size-4.5 overflow-visible"
			>
				<path d="M3 3l10 10M13 3L3 13" strokeWidth="6" className="glass-halo" />
				<path
					d="M3 3l10 10M13 3L3 13"
					stroke="currentColor"
					strokeWidth="2.25"
				/>
			</svg>
		</Button>
	)
}

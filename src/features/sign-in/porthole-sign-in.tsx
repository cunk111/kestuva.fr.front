"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef } from "react"
import { CloseSignIn } from "./close-sign-in"
import { SignInForm } from "./sign-in-form"
import { titleFont } from "./title-font"

type PortholeSignInProps = {
	// Whether the page before this one, in the history of the browser, is the island.
	comesFromIsland: boolean
	// Without the Graphic Scene, there is nothing to see through the veil.
	isOpaque?: boolean
}

// The sign-in, over the whole island. The Porthole itself comes with 007-T3.
export function PortholeSignIn({
	comesFromIsland,
	isOpaque,
}: PortholeSignInProps) {
	const router = useRouter()
	const title = useRef<HTMLHeadingElement>(null)
	const isLeaving = useRef(false)

	// The title rather than the first field: on a phone, a field would open the keyboard at once
	// (plan 007, D9).
	useEffect(() => title.current?.focus(), [])

	const leave = useCallback(() => {
		// The address changes a moment later: a second press would go back once more, out of the site.
		if (isLeaving.current) {
			return
		}
		isLeaving.current = true
		if (comesFromIsland) {
			router.back()
		} else {
			router.replace("/")
		}
	}, [comesFromIsland, router])

	return (
		<div className="absolute inset-0 z-20 text-glass-ink">
			<div
				aria-hidden="true"
				className={`absolute inset-0 ${isOpaque ? "bg-glass-solid" : "sign-in-veil"}`}
			/>
			<section
				aria-labelledby="sign-in-title"
				className="absolute inset-0 overflow-y-auto"
			>
				<div className="mx-auto flex min-h-full w-(--form-width) flex-col justify-center py-20 side-by-side:mr-0 side-by-side:ml-(--form-left) side-by-side:py-6">
					<h1
						id="sign-in-title"
						ref={title}
						tabIndex={-1}
						className={`${titleFont.className} text-[2.75rem] leading-none tracking-tight outline-none min-[1100px]:text-[3.875rem]`}
					>
						Come ashore
					</h1>
					<p className="mt-3 mb-8 text-lg">
						Sign in to pick up where you left off.
					</p>
					<SignInForm onLeave={leave} />
				</div>
			</section>
			<CloseSignIn onClose={leave} />
		</div>
	)
}

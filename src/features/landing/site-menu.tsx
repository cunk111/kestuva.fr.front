"use client"

import { Menu } from "@base-ui/react/menu"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Message } from "@/components/ui/message"
import { askToSignOut } from "@/features/session/ask-to-sign-out"
import { useSession } from "@/features/session/session-provider"
import { createSiteClient } from "@/lib/back-client"

const LINES = "M2 3.5h12M2 8h12M2 12.5h12"
const ENTRY =
	"flex h-11 cursor-pointer select-none items-center rounded-full px-4 font-semibold outline-none data-disabled:cursor-default data-highlighted:bg-glass-active data-highlighted:text-glass-active-ink"

type SigningOut = "not asked" | "waiting" | "done" | "failed"

type SiteMenuProps = {
	// When the Visitor comes back from another part of the site, the focus is again where it was (AC5.2).
	takesFocus: boolean
}

export function SiteMenu({ takesFocus }: SiteMenuProps) {
	const t = useTranslations("Menu")
	const button = useRef<HTMLButtonElement>(null)
	// Inside the page and not at its end, to have the colours of the Theme.
	const place = useRef<HTMLDivElement>(null)

	const { user, setUser } = useSession()
	// Next.js runs the effects again when the island comes back from the Shop (plan 010, D14).
	const hasLeftForShop = useRef(false)
	const [isOpen, setIsOpen] = useState(false)
	const [signingOut, setSigningOut] = useState<SigningOut>("not asked")

	async function signOut() {
		// Still an entry while it waits, so that the focus stays there. A second press sends nothing.
		if (signingOut === "waiting") {
			return
		}
		setSigningOut("waiting")
		if (await askToSignOut(createSiteClient())) {
			setSigningOut("done")
			setUser(null)
			setIsOpen(false)
		} else {
			setSigningOut("failed")
			// Somebody who has closed the Menu must know it too (plan 009, D13).
			setIsOpen(true)
		}
	}

	function open(next: boolean) {
		setIsOpen(next)
		if (next && signingOut !== "waiting") {
			setSigningOut("not asked")
		}
	}

	useEffect(() => {
		if (takesFocus || hasLeftForShop.current) {
			button.current?.focus()
		}
	}, [takesFocus])

	return (
		<div ref={place}>
			<Menu.Root modal={false} open={isOpen} onOpenChange={open}>
				<Menu.Trigger
					ref={button}
					render={<Button variant="secondary" size="icon" />}
					aria-label={t("name")}
					className="absolute top-4 right-4 z-10 shadow-lg data-popup-open:bg-glass-solid"
				>
					<svg
						viewBox="0 0 16 16"
						fill="none"
						strokeLinecap="round"
						aria-hidden="true"
						className="size-4.5 overflow-visible"
					>
						<path d={LINES} strokeWidth="6" className="glass-halo" />
						<path d={LINES} stroke="currentColor" strokeWidth="2.25" />
					</svg>
				</Menu.Trigger>
				<Menu.Portal container={place}>
					{/* Takes the tap that closes the Menu, which would otherwise move the view as well (AC1.3). */}
					<Menu.Backdrop className="fixed inset-0 z-20" />
					<Menu.Positioner align="end" sideOffset={8} className="z-30">
						<Menu.Popup className="glass-blur inset-ring-[1.5px] inset-ring-glass-edge min-w-44 max-w-72 origin-top-right rounded-[1.625rem] bg-glass-reading p-1.5 text-glass-ink shadow-lg outline-none transition duration-200 data-ending-style:scale-95 data-starting-style:scale-95 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
							<Menu.LinkItem
								closeOnClick
								onClick={() => {
									hasLeftForShop.current = true
								}}
								render={<Link href="/shop" />}
								className={ENTRY}
							>
								{t("shop")}
							</Menu.LinkItem>
							{user === undefined && (
								// An entry that changes under the finger would do something else than what was chosen.
								<Menu.Item disabled className={ENTRY}>
									{t("wait")}
								</Menu.Item>
							)}
							{user === null && (
								<Menu.LinkItem
									closeOnClick
									render={<Link href="/sign-in" />}
									className={ENTRY}
								>
									{t("signIn")}
								</Menu.LinkItem>
							)}
							{user && (
								<Menu.Group>
									<Menu.GroupLabel className="wrap-anywhere px-4 pt-2.5 pb-2">
										{user.name}
									</Menu.GroupLabel>
									<Menu.Item
										closeOnClick={false}
										onClick={signOut}
										className={ENTRY}
									>
										{t(signingOut === "waiting" ? "signingOut" : "signOut")}
									</Menu.Item>
								</Menu.Group>
							)}
							{signingOut === "failed" && (
								// The colour of a failure needs more than the glass of the Menu to be read over any scene.
								<div className="mt-1.5 rounded-[1.25rem] bg-glass-solid px-4 py-2.5">
									<Message>{t("stillSignedIn")}</Message>
								</div>
							)}
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			{/* Here and not in the Menu, which can only hold entries. Always there, so that a change is announced. */}
			<p role="alert" className="sr-only">
				{signingOut === "failed" && t("stillSignedIn")}
				{signingOut === "done" && t("signedOut")}
			</p>
		</div>
	)
}

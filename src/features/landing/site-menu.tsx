"use client"

import { Menu } from "@base-ui/react/menu"
import Link from "next/link"
import { useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"

const LINES = "M2 3.5h12M2 8h12M2 12.5h12"

type SiteMenuProps = {
	// When the Visitor comes back from another part of the site, the focus is again where it was (AC5.2).
	takesFocus: boolean
}

export function SiteMenu({ takesFocus }: SiteMenuProps) {
	const button = useRef<HTMLButtonElement>(null)
	// Inside the page and not at its end, to have the colours of the Theme.
	const place = useRef<HTMLDivElement>(null)

	useEffect(() => {
		if (takesFocus) {
			button.current?.focus()
		}
	}, [takesFocus])

	return (
		<div ref={place}>
			<Menu.Root modal={false}>
				<Menu.Trigger
					ref={button}
					render={<Button variant="secondary" size="icon" />}
					aria-label="Menu"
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
						<Menu.Popup className="glass-blur inset-ring-[1.5px] inset-ring-glass-edge min-w-44 origin-top-right rounded-[1.625rem] bg-glass-reading p-1.5 text-glass-ink shadow-lg outline-none transition duration-200 data-ending-style:scale-95 data-starting-style:scale-95 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
							<Menu.LinkItem
								closeOnClick
								render={<Link href="/sign-in" />}
								className="flex h-11 cursor-pointer items-center rounded-full px-4 font-semibold outline-none data-highlighted:bg-glass-active data-highlighted:text-glass-active-ink"
							>
								Sign in
							</Menu.LinkItem>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		</div>
	)
}

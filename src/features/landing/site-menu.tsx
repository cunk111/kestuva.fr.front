"use client"

import { Menu } from "@base-ui/react/menu"
import { useEffect, useRef } from "react"

type SiteMenuProps = {
	onSignIn: () => void
	// When it comes back in the place of the button that closes the sign-in, and takes over its focus.
	takesFocus: boolean
}

// The menu of the site, whose only entry is the sign-in for now. The panel lets the scene show
// through, but stays pale enough for its dark text over a Night sea.
export function SiteMenu({ onSignIn, takesFocus }: SiteMenuProps) {
	const button = useRef<HTMLButtonElement>(null)

	useEffect(() => {
		if (takesFocus) {
			button.current?.focus()
		}
	}, [takesFocus])

	return (
		<Menu.Root modal={false}>
			<Menu.Trigger
				ref={button}
				aria-label="Menu"
				className="grid size-10 cursor-pointer place-items-center rounded-xl bg-white text-slate-900 shadow-md outline-none hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-slate-900 focus-visible:outline-solid focus-visible:-outline-offset-4 data-popup-open:bg-slate-100"
			>
				<svg
					viewBox="0 0 16 16"
					className="size-4"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					aria-hidden="true"
				>
					<path d="M2 4h12M2 8h12M2 12h12" />
				</svg>
			</Menu.Trigger>
			<Menu.Portal>
				{/* Takes the tap that closes the menu, which would otherwise turn the view as well. */}
				<Menu.Backdrop className="fixed inset-0 z-20" />
				<Menu.Positioner align="end" sideOffset={8} className="z-30">
					<Menu.Popup className="min-w-44 origin-top-right rounded-2xl border border-white/70 bg-white/60 p-1.5 text-slate-900 shadow-lg outline-none backdrop-blur-md transition duration-200 data-ending-style:scale-95 data-starting-style:scale-95 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
						<Menu.Item
							onClick={onSignIn}
							className="flex h-11 cursor-pointer items-center rounded-xl px-4 font-medium outline-none data-highlighted:bg-white/70"
						>
							Sign in
						</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	)
}

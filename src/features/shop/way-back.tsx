// For "buttonVariants", which the server cannot call.
"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { buttonVariants } from "@/components/ui/button"

type WayBackProps = { href: "/" | "/shop"; children: ReactNode }

export function WayBack({ href, children }: WayBackProps) {
	return (
		<Link
			href={href}
			className={buttonVariants({
				variant: "secondary",
				// The usual edge is made for a picture behind it: here it would not show.
				className: "inset-ring-glass-line gap-2.5 px-5.5",
			})}
		>
			<svg
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
				className="size-4"
			>
				<path d="M10 3 5 8l5 5" />
			</svg>
			{children}
		</Link>
	)
}

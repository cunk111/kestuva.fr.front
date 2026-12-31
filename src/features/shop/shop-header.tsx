"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { buttonVariants } from "@/components/ui/button"
import { titleFont } from "@/features/sign-in/title-font"

export function ShopHeader() {
	const t = useTranslations("Shop")
	return (
		<header className="mx-auto mb-6 flex max-w-290 flex-wrap items-center justify-between gap-4 sm:mb-10">
			<h1
				className={`${titleFont.className} text-[2.75rem] leading-tight sm:text-[4rem]`}
			>
				{t("title")}
			</h1>
			<Link
				href="/"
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
				{t("island")}
			</Link>
		</header>
	)
}

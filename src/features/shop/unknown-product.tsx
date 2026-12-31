// For "buttonVariants", which the server cannot call.
"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { buttonVariants } from "@/components/ui/button"
import { titleFont } from "@/features/sign-in/title-font"

// For an address that matches no Product: mistyped, or of a Product that has left the Shop (AC3.3).
export function UnknownProduct() {
	const t = useTranslations("Shop")
	return (
		<div className="mx-auto flex max-w-290 flex-col items-start gap-5">
			<h1
				className={`${titleFont.className} text-[2.25rem] leading-tight lg:text-[3.375rem]`}
			>
				{t("unknown")}
			</h1>
			<p className="text-lg">{t("unknownHint")}</p>
			<Link href="/shop" className={buttonVariants()}>
				{t("seeAll")}
			</Link>
		</div>
	)
}

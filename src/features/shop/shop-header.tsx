import { useTranslations } from "next-intl"
import { titleFont } from "@/features/sign-in/title-font"
import { WayBack } from "./way-back"

export function ShopHeader() {
	const t = useTranslations("Shop")
	return (
		<header className="mx-auto mb-6 flex max-w-290 flex-wrap items-center justify-between gap-4 sm:mb-10">
			<h1
				className={`${titleFont.className} text-[2.75rem] leading-tight sm:text-[4rem]`}
			>
				{t("title")}
			</h1>
			<WayBack href="/">{t("island")}</WayBack>
		</header>
	)
}

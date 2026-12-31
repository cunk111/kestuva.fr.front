import { useTranslations } from "next-intl"

// While the back looks for the Products.
export function Unpacking() {
	const t = useTranslations("Shop")
	return (
		<p role="status" className="mx-auto max-w-290">
			{t("loading")}
		</p>
	)
}

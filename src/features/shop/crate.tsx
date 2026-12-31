import { useTranslations } from "next-intl"

// In place of the picture of a Product that has none yet: the back can know a Product before the site has
// its picture (plan 010, D20).
export function Crate() {
	const t = useTranslations("Shop")
	return (
		<svg
			viewBox="0 0 100 100"
			role="img"
			aria-label={t("crate")}
			strokeLinejoin="round"
			className="block w-full"
		>
			<path d="M50 14 86 30 50 46 14 30Z" fill="#d9a066" />
			<path d="M14 30 50 46V88L14 72Z" fill="#b87a45" />
			<path d="M86 30 50 46V88L86 72Z" fill="#96602f" />
			<path
				d="M26 24.7 62 40.7M38 19.3 74 35.3"
				stroke="#a86d3a"
				strokeWidth="1.2"
			/>
			<path d="M14 44 50 60M14 58 50 74" stroke="#8a5529" strokeWidth="1.2" />
			<path d="M86 44 50 60M86 58 50 74" stroke="#6f431e" strokeWidth="1.2" />
			<path
				d="M14 30 50 46V88L14 72ZM17 36 47 82"
				fill="none"
				stroke="#cf9358"
				strokeWidth="4.5"
			/>
			<path
				d="M86 30 50 46V88L86 72ZM83 36 53 82"
				fill="none"
				stroke="#ad733c"
				strokeWidth="4.5"
			/>
			<path
				d="M50 14 86 30 50 46 14 30Z"
				fill="none"
				stroke="#ecb87d"
				strokeWidth="4"
			/>
		</svg>
	)
}

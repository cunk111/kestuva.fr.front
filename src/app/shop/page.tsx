import type { Metadata } from "next"
import { connection } from "next/server"
import { useTranslations } from "next-intl"
import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { Catalogue } from "@/features/shop/catalogue"
import { NoAnswer } from "@/features/shop/no-answer"
import { readCatalogue } from "@/features/shop/read-catalogue"
import { ShopHeader } from "@/features/shop/shop-header"
import { createBackClient } from "@/lib/back-client"
import { readBackUrl } from "@/lib/back-url"

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations("Shop")
	return { title: t("pageTitle") }
}

export default function ShopPage() {
	return (
		<>
			<ShopHeader />
			<Suspense fallback={<Unpacking />}>
				<Shelves />
			</Suspense>
		</>
	)
}

function Unpacking() {
	const t = useTranslations("Shop")
	return (
		<p role="status" className="mx-auto max-w-290">
			{t("loading")}
		</p>
	)
}

async function Shelves() {
	// At each visit, never when the site is built: the stock changes, and the build has no back (plan 010, D16).
	await connection()
	const back = createBackClient(readBackUrl(process.env))
	const products = await readCatalogue(back)
	return products === null ? <NoAnswer /> : <Catalogue products={products} />
}

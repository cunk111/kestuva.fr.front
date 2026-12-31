import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { getTranslations } from "next-intl/server"
import { cache, Suspense } from "react"
import { NoAnswer } from "@/features/shop/no-answer"
import { ProductDetails } from "@/features/shop/product-details"
import { readProduct } from "@/features/shop/read-product"
import { Unpacking } from "@/features/shop/unpacking"
import { createBackClient } from "@/lib/back-client"
import { readBackUrl } from "@/lib/back-url"

type ProductPageProps = PageProps<"/shop/[productId]">

// The title and the page both need the Product: "cache" asks the back once for each visit.
const askForProduct = cache(async (productId: string) => {
	// Never when the site is built: the stock changes, and the build has no back (plan 010, D16).
	await connection()
	return readProduct(createBackClient(readBackUrl(process.env)), productId)
})

export async function generateMetadata({
	params,
}: ProductPageProps): Promise<Metadata> {
	const t = await getTranslations("Shop")
	const answer = await askForProduct((await params).productId)
	switch (answer.kind) {
		case "found":
			return { title: t("productPageTitle", { name: answer.product.name }) }
		case "unknown":
			return { title: t("unknownPageTitle") }
		case "no-answer":
			return { title: t("pageTitle") }
	}
}

export default function ProductPage({ params }: ProductPageProps) {
	return (
		<Suspense fallback={<Unpacking />}>
			<AskedProduct params={params} />
		</Suspense>
	)
}

async function AskedProduct({ params }: Pick<ProductPageProps, "params">) {
	const answer = await askForProduct((await params).productId)
	switch (answer.kind) {
		case "found":
			return <ProductDetails product={answer.product} />
		case "unknown":
			return notFound()
		case "no-answer":
			return <NoAnswer />
	}
}

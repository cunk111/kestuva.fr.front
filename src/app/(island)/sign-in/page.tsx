import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations("SignIn")
	return { title: t("pageTitle") }
}

// LandingView shows the form at this address: it follows the Theme and the scene, which the layout holds.
export default function SignInPage() {
	return null
}

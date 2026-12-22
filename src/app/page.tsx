import type { Metadata } from "next"
import { LandingView } from "@/features/landing/landing-view"

export const metadata: Metadata = {
	title: "Kestuv'Island",
}

export default function LandingPage() {
	return (
		<main>
			<LandingView />
		</main>
	)
}

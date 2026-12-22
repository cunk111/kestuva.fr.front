import type { Metadata } from "next"
import { LoadingSpinner } from "@/features/landing/loading-spinner"

export const metadata: Metadata = {
	title: "Kestuv'Island",
}

export default function LandingPage() {
	return (
		<main className="grid min-h-dvh place-items-center bg-sky-50">
			<LoadingSpinner />
		</main>
	)
}

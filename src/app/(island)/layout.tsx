import type { Metadata } from "next"
import { LandingView } from "@/features/landing/landing-view"

export const metadata: Metadata = {
	title: "Kestuv'Island",
}

// The Landing page and the sign-in are two addresses over the same scene. Next.js keeps a layout in place
// when the address changes, so the scene never starts again (plan 007, D4).
export default function IslandLayout({ children }: LayoutProps<"/">) {
	return (
		<main>
			<LandingView />
			{children}
		</main>
	)
}

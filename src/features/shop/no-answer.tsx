"use client"

import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useTransition } from "react"
import { Button } from "@/components/ui/button"
import { Message } from "@/components/ui/message"

// In place of the Products when the back does not give them (AC2.4).
export function NoAnswer() {
	const t = useTranslations("Shop")
	const router = useRouter()
	const [isTrying, startTrying] = useTransition()

	function tryAgain() {
		// Not disabled while it waits, so that the focus stays there. A second press asks nothing.
		if (!isTrying) {
			startTrying(() => router.refresh())
		}
	}

	return (
		<div className="mx-auto flex max-w-290 flex-col items-start gap-5">
			{/* Always there, so that a second failure is announced too. */}
			<div role="alert" className="min-h-6">
				{!isTrying && <Message>{t("noAnswer")}</Message>}
			</div>
			<Button onClick={tryAgain}>{t(isTrying ? "trying" : "tryAgain")}</Button>
		</div>
	)
}

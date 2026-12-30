"use client"

import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useState,
} from "react"
import { createBackClient } from "@/lib/back-client"
import { askWhoIsThere, type User } from "./who-is-there"

// undefined until the back has answered, null for a Visitor.
const SessionContext = createContext<User | null | undefined>(undefined)

export const useSession = () => ({
	user: useContext(SessionContext),
	setUser: (_user: User | null) => {},
})

export function SessionProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>()

	useEffect(() => {
		const client = createBackClient(`${window.location.origin}/api`)
		// Only the last question counts: an earlier answer can arrive after it.
		let question = 0

		async function ask() {
			question += 1
			const asked = question
			setUser(undefined)
			const answer = await askWhoIsThere(client)
			if (asked === question) {
				setUser(answer)
			}
		}

		// Back can show the page as it was, with a User who has signed out since (plan 009, D7).
		function askOnReturn({ persisted }: PageTransitionEvent) {
			if (persisted) {
				ask()
			}
		}

		ask()
		window.addEventListener("pageshow", askOnReturn)
		return () => {
			question += 1
			window.removeEventListener("pageshow", askOnReturn)
		}
	}, [])

	return <SessionContext value={user}>{children}</SessionContext>
}

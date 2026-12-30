"use client"

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react"
import { createSiteClient } from "@/lib/back-client"
import { askWhoIsThere, type User } from "./who-is-there"

type Session = {
	// undefined until the back has answered, null for a Visitor.
	user: User | null | undefined
	// For what the page learns by itself, when somebody signs in.
	setUser: (user: User | null) => void
}

const SessionContext = createContext<Session>({
	user: undefined,
	setUser: () => {},
})

export const useSession = () => useContext(SessionContext)

export function SessionProvider({ children }: { children: ReactNode }) {
	const [user, setKnownUser] = useState<User | null>()
	// Only what was learnt last counts: the answer to an earlier question can arrive after it.
	const question = useRef(0)

	const setUser = useCallback((known: User | null) => {
		question.current += 1
		setKnownUser(known)
	}, [])

	useEffect(() => {
		const client = createSiteClient()

		async function ask() {
			question.current += 1
			const asked = question.current
			setKnownUser(undefined)
			const answer = await askWhoIsThere(client)
			if (asked === question.current) {
				setKnownUser(answer)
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
			question.current += 1
			window.removeEventListener("pageshow", askOnReturn)
		}
	}, [])

	const session = useMemo(() => ({ user, setUser }), [user, setUser])
	return <SessionContext value={session}>{children}</SessionContext>
}

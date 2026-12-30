"use client"

import type { ReactNode } from "react"
import type { User } from "./who-is-there"

export const useUser = (): User | null | undefined => null

export function SessionProvider({ children }: { children: ReactNode }) {
	return children
}

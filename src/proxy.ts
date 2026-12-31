import type { paths } from "@cunk111/kestuva-contract"
import { type NextRequest, NextResponse } from "next/server"
import { askWhoIsThere } from "@/features/session/who-is-there"
import { createBackClient } from "@/lib/back-client"
import { readBackUrl } from "@/lib/back-url"

export const config = { matcher: ["/api/:path*", "/sign-in"] }

// Written out, so that a route added to the back is not open to browsers by accident (plan 009, D5). A path
// added to the contract does not compile until somebody decides here.
const RELAYED: Record<keyof paths, readonly string[]> = {
	"/session": ["GET", "POST", "DELETE"],
	"/demo-user": ["GET"],
	// Only the server of the site asks for the Products (plan 010, D17).
	"/products": [],
	"/products/{productId}": [],
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
	const back = readBackUrl(process.env)
	const { pathname } = request.nextUrl
	if (pathname === "/sign-in") {
		return (await isSignedIn(request, back))
			? NextResponse.redirect(new URL("/", request.url))
			: NextResponse.next()
	}
	const path = pathname.slice("/api".length)
	const methods = new Map(Object.entries(RELAYED)).get(path)
	return methods?.includes(request.method)
		? NextResponse.rewrite(new URL(path, back))
		: new NextResponse(null, { status: 404 })
}

// Here rather than in the page, whose form would show before the answer (AC1.6).
async function isSignedIn(request: NextRequest, back: string) {
	const cookie = request.headers.get("cookie")
	// Most Visitors have no cookie: their form does not wait for the back.
	return (
		cookie !== null &&
		(await askWhoIsThere(createBackClient(back), { cookie })) !== null
	)
}

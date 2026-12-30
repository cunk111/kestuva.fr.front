import { type NextRequest, NextResponse } from "next/server"

export const config = { matcher: ["/api/:path*", "/sign-in"] }

export async function proxy(_request: NextRequest): Promise<NextResponse> {
	return NextResponse.next()
}

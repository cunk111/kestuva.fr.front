import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const nextConfig: NextConfig = {
	// The container image runs the self-contained server that this output produces.
	output: "standalone",
	cacheComponents: true,
	partialPrefetching: true,
	turbopack: {
		rules: {
			"*.css": {
				loaders: ["@tailwindcss/turbopack"],
				as: "*.css",
			},
		},
	},
}

const withTexts = createNextIntlPlugin({
	requestConfig: "./src/i18n/request.ts",
	// Writes messages/en.d.json.ts, which lets TypeScript read the values that each text needs.
	experimental: { createMessagesDeclaration: "./messages/en.json" },
})

export default withTexts(nextConfig)

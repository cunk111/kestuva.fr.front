import type { NextConfig } from "next"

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

export default nextConfig

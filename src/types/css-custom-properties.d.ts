import "react"

// Lets inline styles set CSS custom properties (--name) with type checking, instead of casting.
declare module "react" {
	interface CSSProperties {
		[customProperty: `--${string}`]: string | number | undefined
	}
}

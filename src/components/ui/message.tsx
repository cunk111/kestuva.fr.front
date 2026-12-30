import type { ComponentProps } from "react"

// What went wrong. The picture is there so that colour is not the only sign (spec 008, AC3.5).
export function Message({ children, ...props }: ComponentProps<"p">) {
	return (
		<p
			className="flex items-center gap-2 font-semibold text-[0.9375rem] text-glass-error"
			{...props}
		>
			<svg
				viewBox="0 0 16 16"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.75"
				strokeLinecap="round"
				aria-hidden="true"
				className="size-4.5 shrink-0"
			>
				<circle cx="8" cy="8" r="7" />
				<path d="M8 4.5v4M8 11.25v.01" />
			</svg>
			{children}
		</p>
	)
}

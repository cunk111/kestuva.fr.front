"use client"

import { cn } from "cn"
import { type ComponentProps, type ReactNode, useId } from "react"

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
	label: string
	// What is wrong with what is typed, and how to put it right.
	message?: string | undefined
	// A button at the end of the field.
	children?: ReactNode
}

// With a message, the outline is thicker and the message has a picture: colour is not the only sign
// (spec 008, AC3.5).
export function TextField({
	label,
	message,
	children,
	className,
	...props
}: TextFieldProps) {
	const id = useId()
	const messageId = `${id}-message`
	const hasMessage = message !== undefined
	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor={id} className="font-semibold text-[0.9375rem]">
				{label}
			</label>
			<div className="relative">
				<input
					id={id}
					aria-invalid={hasMessage}
					aria-describedby={hasMessage ? messageId : undefined}
					className={cn(
						// Under 16 pixels, an iPhone zooms in on the field.
						"inset-ring-[1.5px] inset-ring-glass-line h-13 w-full rounded-full bg-glass-reading px-5 text-[1.0625rem] text-glass-ink outline-offset-3 focus-visible:outline-3 focus-visible:outline-glass-ink focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-glass-solid aria-invalid:inset-ring-3 aria-invalid:inset-ring-glass-error",
						className,
					)}
					{...props}
				/>
				{children}
			</div>
			{hasMessage && (
				<p
					id={messageId}
					className="flex items-center gap-2 font-semibold text-[0.9375rem] text-glass-error"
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
					{message}
				</p>
			)}
		</div>
	)
}

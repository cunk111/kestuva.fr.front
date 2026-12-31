"use client"

import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// The look of the buttons over the Graphic Scene (spec 008, AC3.1 to AC3.4): the colours follow the Theme
// of the page. The focus is a double ring, one light and one dark, so that one of them shows on any scene.
const buttonVariants = cva(
	"inline-flex shrink-0 cursor-pointer select-none items-center justify-center rounded-full whitespace-nowrap outline-offset-3 transition-colors focus-visible:outline-3 focus-visible:outline-glass-ink focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-glass-solid disabled:pointer-events-none disabled:opacity-50",
	{
		variants: {
			variant: {
				main: "bg-glass-action font-bold text-glass-action-ink shadow-lg hover:bg-glass-action-hover",
				secondary:
					"glass-blur inset-ring-[1.5px] inset-ring-glass-edge bg-glass font-semibold text-glass-ink hover:bg-glass-solid",
			},
			size: {
				text: "h-13 px-7 text-[1.0625rem]",
				icon: "size-13",
			},
		},
		defaultVariants: {
			variant: "main",
			size: "text",
		},
	},
)

function Button({
	className,
	variant,
	size,
	...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
	return (
		<ButtonPrimitive
			data-slot="button"
			className={cn(buttonVariants({ variant, size, className }))}
			{...props}
		/>
	)
}

export { Button, buttonVariants }

import localFont from "next/font/local"
import "./globals.css"

const figtree = localFont({
	src: "../../public/fonts/figtree.woff2",
	weight: "300 900",
	variable: "--font-figtree",
})

export default function RootLayout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en" className={figtree.variable}>
			<body>{children}</body>
		</html>
	)
}

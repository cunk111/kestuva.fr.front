import localFont from "next/font/local"
import { NextIntlClientProvider } from "next-intl"
import { SessionProvider } from "@/features/session/session-provider"
import { ThemeProvider } from "@/features/theme/theme-provider"
import { LANGUAGE, MESSAGES } from "@/i18n/language"
import "./globals.css"

const figtree = localFont({
	src: "../../public/fonts/figtree.woff2",
	weight: "300 900",
	variable: "--font-figtree",
})

export default function RootLayout({ children }: LayoutProps<"/">) {
	return (
		<html lang={LANGUAGE} className={figtree.variable}>
			<body>
				<NextIntlClientProvider locale={LANGUAGE} messages={MESSAGES}>
					<SessionProvider>
						<ThemeProvider>{children}</ThemeProvider>
					</SessionProvider>
				</NextIntlClientProvider>
			</body>
		</html>
	)
}

import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Feedy — Discord Bot Dashboard",
  description: "Manage your Discord server's welcome messages, invite tracking, and social media feeds.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{
        margin: 0,
        fontFamily: "system-ui, sans-serif",
        background: "#1e1e2e",
        color: "#e0e0e0",
        minHeight: "100vh",
      }}>
        {children}
      </body>
    </html>
  )
}

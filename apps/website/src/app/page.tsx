"use client"

import { useCallback } from "react"

const CLIENT_ID = process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID

export default function Home() {
  const login = useCallback(() => {
    const redirectUri = `${window.location.origin}/api/auth/callback`
    const url = `https://discord.com/api/oauth2/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=identify+guilds`
    window.location.href = url
  }, [])

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "4rem 1rem", textAlign: "center" }}>
      <h1 style={{ fontSize: "3rem", marginBottom: "0.5rem", color: "#ffffff" }}>Feedy</h1>
      <p style={{ fontSize: "1.2rem", color: "#a0a0b0", marginBottom: "2rem" }}>
        Welcome messages, invite tracking, and social media feeds for your Discord server.
      </p>
      <button
        onClick={login}
        style={{
          display: "inline-block",
          padding: "0.75rem 2rem",
          background: "#5865f2",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          fontSize: "1.1rem",
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        Login with Discord
      </button>
    </main>
  )
}

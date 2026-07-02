"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"

interface Guild {
  id: string
  name: string
  icon: string | null
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

function getDiscordGuildIcon(guild: Guild): string {
  return guild.icon
    ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png`
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(guild.name)}&background=5865f2&color=fff`
}

function DashboardContent() {
  const searchParams = useSearchParams()
  const [guilds, setGuilds] = useState<Guild[]>([])

  useEffect(() => {
    const urlToken = searchParams.get("token")
    if (urlToken) {
      localStorage.setItem("feedy_token", urlToken)
      window.history.replaceState({}, "", "/dashboard")
    }

    const token = localStorage.getItem("feedy_token")
    if (!token) {
      window.location.href = "/"
      return
    }

    async function load() {
      const userRes = await fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const userData = await userRes.json()
      if (!userData) {
        localStorage.removeItem("feedy_token")
        window.location.href = "/"
        return
      }

      const guildsRes = await fetch(`${API_URL}/api/guilds`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const guildsData = await guildsRes.json()
      if (guildsData) setGuilds(guildsData)
    }
    load()
  }, [searchParams])

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "2rem 1rem" }}>
      <h1 style={{ color: "#ffffff" }}>Your Servers</h1>
      {guilds.length === 0 && <p style={{ color: "#a0a0b0" }}>No servers found. Make sure the bot is in your server.</p>}
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))" }}>
        {guilds.map((guild) => (
          <a
            key={guild.id}
            href={`/dashboard/${guild.id}`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              padding: "1rem",
              border: "1px solid #313338",
              borderRadius: 8,
              textDecoration: "none",
              color: "#e0e0e0",
              background: "#2b2d31",
              transition: "border-color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#5865f2")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#313338")}
          >
            <img
              src={getDiscordGuildIcon(guild)}
              alt={guild.name}
              width={48}
              height={48}
              style={{ borderRadius: "50%" }}
            />
            <strong>{guild.name}</strong>
          </a>
        ))}
      </div>
    </main>
  )
}

export default function Dashboard() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <DashboardContent />
    </Suspense>
  )
}

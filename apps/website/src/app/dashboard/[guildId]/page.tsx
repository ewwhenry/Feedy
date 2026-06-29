"use client"

import { Suspense, useEffect, useState } from "react"
import { useParams } from "next/navigation"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

interface GuildConfig {
  guildId: string
  welcomeEnabled: boolean
  welcomeChannelId: string | null
  welcomeMessage: string | null
  welcomeBackgroundUrl: string | null
  leaveEnabled: boolean
  leaveChannelId: string | null
  leaveMessage: string | null
  leaveBackgroundUrl: string | null
}

type Tab = "welcome" | "invites" | "social"

function GuildDashboardContent() {
  const params = useParams()
  const guildId = params.guildId as string
  const [config, setConfig] = useState<GuildConfig | null>(null)
  const [tab, setTab] = useState<Tab>("welcome")

  useEffect(() => {
    const token = localStorage.getItem("feedy_token")
    if (!token) {
      window.location.href = "/"
      return
    }

    fetch(`${API_URL}/api/guilds/${guildId}/config`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then(setConfig)
  }, [guildId])

  const tabs: { key: Tab; label: string }[] = [
    { key: "welcome", label: "Welcome & Leave" },
    { key: "invites", label: "Invite Tracking" },
    { key: "social", label: "Social Feeds" },
  ]

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "2rem 1rem" }}>
      <h1>Server Settings</h1>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem" }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: "0.5rem 1rem",
              border: tab === t.key ? "2px solid #5865f2" : "1px solid #ccc",
              borderRadius: 6,
              background: tab === t.key ? "#5865f2" : "#fff",
              color: tab === t.key ? "#fff" : "#333",
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "welcome" && config && (
        <div>
          <h2>Welcome Messages</h2>
          <p>Channel: {config.welcomeChannelId ? `<#${config.welcomeChannelId}>` : "Not set"}</p>
          <p>Message: {config.welcomeMessage ?? "Default"}</p>
          <p>Enabled: {config.welcomeEnabled ? "Yes" : "No"}</p>

          <h2>Leave Messages</h2>
          <p>Channel: {config.leaveChannelId ? `<#${config.leaveChannelId}>` : "Not set"}</p>
          <p>Message: {config.leaveMessage ?? "Default"}</p>
          <p>Enabled: {config.leaveEnabled ? "Yes" : "No"}</p>
        </div>
      )}

      {tab === "invites" && <p>Invite tracking leaderboard coming soon.</p>}
      {tab === "social" && <p>Social feed management coming soon.</p>}
    </main>
  )
}

export default function GuildDashboard() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <GuildDashboardContent />
    </Suspense>
  )
}

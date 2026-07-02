"use client"

import { Suspense, useEffect, useState, useCallback } from "react"
import { useParams } from "next/navigation"
import { WelcomeEditor } from "../../../components/WelcomeEditor"
import type { WelcomeLayoutData } from "../../../components/WelcomeEditor"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

interface GuildConfig {
  guildId: string
  welcomeEnabled: boolean
  welcomeChannelId: string | null
  welcomeMessage: string | null
  welcomeBackgroundUrl: string | null
  welcomeBackgroundColor: string
  welcomeBackgroundColorEnd: string
  welcomeTextColor: string
  welcomeLayout: string | null
  leaveEnabled: boolean
  leaveChannelId: string | null
  leaveMessage: string | null
}

interface TwitchStreamer {
  id: string
  streamerName: string
  channelId: string
  message: string | null
  isLive: boolean
  lastLiveAt: string | null
}

interface DiscordChannel {
  id: string
  name: string
}

interface DiscordRole {
  id: string
  name: string
  color: number
}

type Section = "welcome" | "twitch" | "invites" | "social"

function ChannelSelect({ value, onChange, channels, label }: {
  value: string | null
  onChange: (id: string | null) => void
  channels: DiscordChannel[]
  label: string
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem", marginBottom: "1rem" }}>
      <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>{label}</label>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        style={{
          padding: "0.5rem 0.75rem",
          border: "1px solid #3a3a44",
          borderRadius: 6,
          background: "#1e1e2e",
          color: "#e0e0e0",
          fontSize: "0.9rem",
          outline: "none",
          cursor: "pointer",
        }}
      >
        <option value="">— None —</option>
        {channels.map((ch) => (
          <option key={ch.id} value={ch.id}>
            #{ch.name}
          </option>
        ))}
      </select>
    </div>
  )
}

function createDefaultLayout(color?: string, colorEnd?: string, textColor?: string): WelcomeLayoutData {
  return {
    background: { type: "gradient", color: color ?? "#5865f2", colorEnd: colorEnd ?? "#4752c4" },
    elements: [
      { id: "avatar", type: "avatar", x: 50, y: 22, size: 120, borderRadius: 60 },
      { id: "title", type: "text", x: 50, y: 58, text: "Welcome, {username}!", fontSize: 32, color: textColor ?? "#ffffff", align: "center", bold: true },
      { id: "subtitle", type: "text", x: 50, y: 70, text: "You are member #{memberCount} of", fontSize: 18, color: "#e0e0e0", align: "center" },
      { id: "guild", type: "text", x: 50, y: 78, text: "{guildName}", fontSize: 22, color: textColor ?? "#ffffff", align: "center", bold: true },
    ],
  }
}

function GuildDashboardContent() {
  const params = useParams()
  const guildId = params.guildId as string
  const [config, setConfig] = useState<GuildConfig | null>(null)
  const [streamers, setStreamers] = useState<TwitchStreamer[]>([])
  const [channels, setChannels] = useState<DiscordChannel[]>([])
  const [layout, setLayout] = useState<WelcomeLayoutData | null>(null)
  const [section, setSection] = useState<Section>("welcome")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState("")
  const [newChannelId, setNewChannelId] = useState("")
  const [newMessage, setNewMessage] = useState("")

  const token = typeof window !== "undefined" ? localStorage.getItem("feedy_token") : null

  useEffect(() => {
    if (!token) {
      window.location.href = "/"
      return
    }

    fetch(`${API_URL}/api/guilds/${guildId}/config`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setConfig({ ...data, guildId })
        if (data.welcomeLayout) {
          try { setLayout(JSON.parse(data.welcomeLayout)) } catch { setLayout(createDefaultLayout()) }
        } else {
          setLayout(createDefaultLayout(data.welcomeBackgroundColor, data.welcomeBackgroundColorEnd, data.welcomeTextColor))
        }
      })

    fetch(`${API_URL}/api/guilds/${guildId}/channels`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then(setChannels)
  }, [guildId, token])

  useEffect(() => {
    if (section !== "twitch" || !token) return
    fetch(`${API_URL}/api/guilds/${guildId}/twitch`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then(setStreamers)
  }, [guildId, section, token])

  const save = useCallback(async (updates: Partial<GuildConfig>) => {
    if (!config || !token) return
    setSaving(true)
    setSaved(false)

    const next = { ...config, ...updates }
    setConfig(next)

    try {
      const res = await fetch(`${API_URL}/api/guilds/${guildId}/config`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(next),
      })
      if (res.ok) {
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      }
    } finally {
      setSaving(false)
    }
  }, [config, guildId, token])

  const saveLayout = useCallback(async (newLayout: WelcomeLayoutData) => {
    if (!config || !token) return
    const json = JSON.stringify(newLayout)
    setLayout(newLayout)
    await fetch(`${API_URL}/api/guilds/${guildId}/config`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ...config, welcomeLayout: json }),
    })
  }, [config, guildId, token])

  const addStreamer = useCallback(async () => {
    if (!newName.trim() || !newChannelId || !token) return
    setAdding(true)
    try {
      const res = await fetch(`${API_URL}/api/guilds/${guildId}/twitch`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          streamerName: newName.trim(),
          channelId: newChannelId,
          message: newMessage.trim() || null,
        }),
      })
      if (res.ok) {
        const created = await res.json()
        setStreamers((prev) => [created, ...prev])
        setNewName("")
        setNewChannelId("")
        setNewMessage("")
      } else {
        const err = await res.json()
        alert(err.error ?? "Failed to add streamer")
      }
    } finally {
      setAdding(false)
    }
  }, [newName, newChannelId, newMessage, guildId, token])

  const removeStreamer = useCallback(async (id: string) => {
    if (!token) return
    const res = await fetch(`${API_URL}/api/guilds/${guildId}/twitch/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      setStreamers((prev) => prev.filter((s) => s.id !== id))
    }
  }, [guildId, token])

  const navItems: { key: Section; label: string }[] = [
    { key: "welcome", label: "Welcome & Leave" },
    { key: "twitch", label: "Twitch" },
    { key: "invites", label: "Invites" },
    { key: "social", label: "Social Feeds" },
  ]

  const inputStyle = {
    padding: "0.5rem 0.75rem",
    border: "1px solid #3a3a44",
    borderRadius: 6,
    background: "#1e1e2e",
    color: "#e0e0e0",
    fontSize: "0.9rem",
    outline: "none",
  } as const

  const fieldStyle = {
    display: "flex",
    flexDirection: "column" as const,
    gap: "0.25rem",
    marginBottom: "1rem",
  }

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem 1rem", display: "flex", gap: "2rem" }}>
      <nav style={{
        width: 200,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        gap: "0.25rem",
      }}>
        <h2 style={{ color: "#ffffff", fontSize: "1rem", margin: "0 0 0.5rem 0", padding: "0 0.75rem" }}>
          Server Settings
        </h2>
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => setSection(item.key)}
            style={{
              padding: "0.6rem 0.75rem",
              border: "none",
              borderRadius: 6,
              background: section === item.key ? "#5865f2" : "transparent",
              color: section === item.key ? "#fff" : "#a0a0b0",
              cursor: "pointer",
              fontSize: "0.9rem",
              textAlign: "left",
              fontWeight: section === item.key ? 600 : 400,
              transition: "background 0.15s, color 0.15s",
            }}
            onMouseEnter={(e) => {
              if (section !== item.key) {
                e.currentTarget.style.background = "#2b2d31"
                e.currentTarget.style.color = "#e0e0e0"
              }
            }}
            onMouseLeave={(e) => {
              if (section !== item.key) {
                e.currentTarget.style.background = "transparent"
                e.currentTarget.style.color = "#a0a0b0"
              }
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div style={{ flex: 1, minWidth: 0 }}>
        {section === "welcome" && config && (
          <>
            <section style={{ marginBottom: "3rem" }}>
              <h2 style={{ color: "#ffffff", marginTop: 0 }}>Welcome Messages</h2>

              <div style={fieldStyle}>
                <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>Enabled</label>
                <input
                  type="checkbox"
                  checked={config.welcomeEnabled}
                  onChange={(e) => save({ welcomeEnabled: e.target.checked })}
                />
              </div>

              <ChannelSelect
                label="Channel"
                value={config.welcomeChannelId}
                onChange={(id) => save({ welcomeChannelId: id })}
                channels={channels}
              />

              <div style={fieldStyle}>
                <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>Message template</label>
                <input
                  style={inputStyle}
                  value={config.welcomeMessage ?? ""}
                  onChange={(e) => save({ welcomeMessage: e.target.value || null })}
                  placeholder='Use {user} and {server}'
                />
              </div>

              <div style={fieldStyle}>
                <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>Background image URL</label>
                <input
                  style={inputStyle}
                  value={config.welcomeBackgroundUrl ?? ""}
                  onChange={(e) => save({ welcomeBackgroundUrl: e.target.value || null })}
                  placeholder="https://example.com/bg.png"
                />
              </div>

            </section>

            <section style={{ marginBottom: "3rem" }}>
              <h2 style={{ color: "#ffffff" }}>Card Editor</h2>
              {layout && (
                <WelcomeEditor
                  layout={layout}
                  avatarUrl={"https://cdn.discordapp.com/embed/avatars/0.png"}
                  username="NewUser"
                  guildName={config.welcomeMessage?.replace(/{server}/g, "Server Name") ?? "Server Name"}
                  memberCount={42}
                  onChange={saveLayout}
                />
              )}
            </section>

            <section style={{ marginBottom: "3rem" }}>
              <h2 style={{ color: "#ffffff" }}>Leave Messages</h2>

              <div style={fieldStyle}>
                <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>Enabled</label>
                <input
                  type="checkbox"
                  checked={config.leaveEnabled}
                  onChange={(e) => save({ leaveEnabled: e.target.checked })}
                />
              </div>

              <ChannelSelect
                label="Channel"
                value={config.leaveChannelId}
                onChange={(id) => save({ leaveChannelId: id })}
                channels={channels}
              />

              <div style={fieldStyle}>
                <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>Message template</label>
                <input
                  style={inputStyle}
                  value={config.leaveMessage ?? ""}
                  onChange={(e) => save({ leaveMessage: e.target.value || null })}
                  placeholder='Use {user} and {server}'
                />
              </div>
            </section>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "1rem 0" }}>
              {saving && <span style={{ color: "#a0a0b0" }}>Saving...</span>}
              {saved && <span style={{ color: "#43b581", fontWeight: 500 }}>Saved!</span>}
            </div>
          </>
        )}

        {section === "welcome" && !config && <p style={{ color: "#a0a0b0" }}>Loading...</p>}

        {section === "twitch" && (
          <>
            <h2 style={{ color: "#ffffff", marginTop: 0 }}>Twitch Streamers</h2>

            <div style={{
              background: "#2b2d31",
              border: "1px solid #3a3a44",
              borderRadius: 8,
              padding: "1rem",
              marginBottom: "1.5rem",
            }}>
              <h3 style={{ color: "#e0e0e0", fontSize: "0.95rem", margin: "0 0 0.75rem 0" }}>Add Streamer</h3>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "flex-end" }}>
                <div style={fieldStyle}>
                  <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>Username</label>
                  <input
                    style={{ ...inputStyle, width: 160 }}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Twitch username"
                  />
                </div>
                <div style={{ ...fieldStyle, minWidth: 200 }}>
                  <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>Alert channel</label>
                  <select
                    value={newChannelId}
                    onChange={(e) => setNewChannelId(e.target.value)}
                    style={{
                      padding: "0.5rem 0.75rem",
                      border: "1px solid #3a3a44",
                      borderRadius: 6,
                      background: "#1e1e2e",
                      color: "#e0e0e0",
                      fontSize: "0.9rem",
                      outline: "none",
                      cursor: "pointer",
                    }}
                  >
                    <option value="">— Select channel —</option>
                    {channels.map((ch) => (
                      <option key={ch.id} value={ch.id}>#{ch.name}</option>
                    ))}
                  </select>
                </div>
                <div style={fieldStyle}>
                  <label style={{ color: "#a0a0b0", fontSize: "0.85rem", fontWeight: 500 }}>Message (optional)</label>
                  <input
                    style={{ ...inputStyle, width: 220 }}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder='Use {streamer}, {url}, {game}'
                  />
                </div>
                <button
                  onClick={addStreamer}
                  disabled={adding || !newName.trim() || !newChannelId}
                  style={{
                    padding: "0.5rem 1rem",
                    background: "#5865f2",
                    color: "#fff",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                    fontWeight: 500,
                    opacity: adding || !newName.trim() || !newChannelId ? 0.5 : 1,
                    height: 36,
                  }}
                >
                  {adding ? "Adding..." : "Add"}
                </button>
              </div>
            </div>

            {streamers.length === 0 && (
              <p style={{ color: "#a0a0b0" }}>No Twitch streamers tracked yet.</p>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {streamers.map((s) => {
                const ch = channels.find((c) => c.id === s.channelId)
                return (
                  <div
                    key={s.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "1rem",
                      padding: "0.75rem 1rem",
                      background: "#2b2d31",
                      border: "1px solid #3a3a44",
                      borderRadius: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: 1, minWidth: 0 }}>
                      <span style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: s.isLive ? "#43b581" : "#4e5058",
                        flexShrink: 0,
                      }} />
                      <strong style={{ color: "#e0e0e0" }}>{s.streamerName}</strong>
                      <span style={{ color: s.isLive ? "#43b581" : "#a0a0b0", fontSize: "0.85rem" }}>
                        {s.isLive ? "🔴 LIVE" : "⭕ offline"}
                      </span>
                      <span style={{ color: "#a0a0b0", fontSize: "0.85rem", marginLeft: "auto" }}>
                        {ch ? <code style={{ background: "#1e1e2e", padding: "0.15rem 0.4rem", borderRadius: 4 }}>#{ch.name}</code> : <code style={{ background: "#1e1e2e", padding: "0.15rem 0.4rem", borderRadius: 4 }}>{s.channelId}</code>}
                      </span>
                    </div>
                    <button
                      onClick={() => removeStreamer(s.id)}
                      style={{
                        padding: "0.35rem 0.75rem",
                        background: "transparent",
                        color: "#ed4245",
                        border: "1px solid #ed4245",
                        borderRadius: 6,
                        cursor: "pointer",
                        fontSize: "0.85rem",
                        fontWeight: 500,
                        flexShrink: 0,
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {section === "invites" && <p style={{ color: "#a0a0b0" }}>Invite tracking leaderboard coming soon.</p>}
        {section === "social" && <p style={{ color: "#a0a0b0" }}>Social feed management coming soon.</p>}
      </div>
    </main>
  )
}

export default function GuildDashboard() {
  return (
    <Suspense fallback={<p style={{ color: "#a0a0b0", padding: "2rem" }}>Loading...</p>}>
      <GuildDashboardContent />
    </Suspense>
  )
}

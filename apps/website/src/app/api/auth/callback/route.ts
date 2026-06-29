import { NextResponse } from "next/server"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get("code")

  if (!code) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  try {
    const res = await fetch(`${API_URL}/api/auth/discord`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    })

    if (!res.ok) {
      return NextResponse.redirect(new URL("/", request.url))
    }

    const data = await res.json()

    return NextResponse.redirect(new URL(`/dashboard?token=${data.token}`, request.url))
  } catch {
    return NextResponse.redirect(new URL("/", request.url))
  }
}

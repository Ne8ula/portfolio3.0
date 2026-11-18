import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Archivo, IBM_Plex_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { PROFILE } from '@/lib/portfolio/profile'
import { SITE_URL } from '@/lib/site/site'
import './globals.css'

const archivo = Archivo({
  subsets: ['latin'], axes: ['wdth'], variable: '--font-sans', display: 'swap',
  fallback: ['Arial Narrow', 'Arial', 'Helvetica Neue', 'sans-serif'],
})
const mono = IBM_Plex_Mono({
  subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-mono', display: 'swap',
  fallback: ['ui-monospace', 'Cascadia Mono', 'Consolas', 'monospace'],
})

export const metadata: Metadata = {
  title: `${PROFILE.name} — ${PROFILE.targetRole}`,
  description: PROFILE.summary,
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: '/' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable}`}>
      <body>{children}<Analytics /></body>
    </html>
  )
}

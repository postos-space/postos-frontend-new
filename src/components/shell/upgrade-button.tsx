"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { SparklesIcon } from "lucide-react"

import SpecularButton from "@/components/reactbits/SpecularButton"

/**
 * Secondary to "Create": a quiet surface button whose rim catches a lavender
 * highlight that follows the cursor as it comes near (React Bits SpecularButton).
 */
export function UpgradeButton({ className }: { className?: string }) {
  const router = useRouter()
  const gradientId = React.useId()
  return (
    // Wrapped: the button's own display rule would override a `hidden` class.
    <span className={className}>
      <SpecularButton
        size="sm"
        radius={12}
        tint="var(--app-card)"
        tintOpacity={1}
        textColor="var(--app-fg)"
        lineColor="#8d80ff"
        baseColor="#5c5c5c"
        intensity={0.95}
        shineSize={49}
        shineFade={40}
        thickness={2.3}
        speed={0.2}
        followMouse
        proximity={210}
        autoAnimate={false}
        style={{ height: 44, padding: "0 18px", fontSize: 15, letterSpacing: "0.02em", fontWeight: 400 }}
        onClick={() => router.push("/upgrade")}
      >
        <span className="flex items-center gap-2">
          <svg aria-hidden width="0" height="0" className="absolute">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#8d80ff" />
                <stop offset="55%" stopColor="#f6b6dc" />
                <stop offset="100%" stopColor="#f5b58a" />
              </linearGradient>
            </defs>
          </svg>
          <SparklesIcon
            className="size-4"
            stroke={`url(#${gradientId})`}
            fill={`url(#${gradientId})`}
            fillOpacity={0.25}
            strokeWidth={1.8}
          />
          Upgrade
        </span>
      </SpecularButton>
    </span>
  )
}

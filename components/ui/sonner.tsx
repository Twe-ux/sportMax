"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

// Thème clair uniquement (pas de thème sombre en v1).
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      position="top-center"
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--ink)",
          "--normal-text": "var(--ink-foreground)",
          "--normal-border": "var(--ink)",
          "--border-radius": "var(--radius)",
          fontFamily: "var(--font-barlow), system-ui, sans-serif",
        } as React.CSSProperties
      }
      toastOptions={{ style: { fontSize: "15px" } }}
      {...props}
    />
  )
}

export { Toaster }

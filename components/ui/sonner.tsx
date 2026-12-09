"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

// Toasts sur aplat clair pour se détacher du fond sombre.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      position="top-center"
      offset="max(16px, calc(env(safe-area-inset-top) + 8px))"
      mobileOffset="max(16px, calc(env(safe-area-inset-top) + 8px))"
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--foreground)",
          "--normal-text": "var(--background)",
          "--normal-border": "var(--foreground)",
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

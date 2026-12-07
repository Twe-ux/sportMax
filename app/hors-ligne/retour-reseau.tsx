"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"

/** Recharge l'app dès que le réseau revient, ou à la demande. */
export function RetourReseau() {
  useEffect(() => {
    const recharger = () => window.location.replace("/")
    window.addEventListener("online", recharger)
    return () => window.removeEventListener("online", recharger)
  }, [])

  return (
    <Button size="lg" variant="onInk" onClick={() => window.location.replace("/")}>
      Réessayer
    </Button>
  )
}

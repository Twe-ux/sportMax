import { seDeconnecter } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"

export function Deconnexion() {
  return (
    <form action={seDeconnecter} className="flex justify-center pt-2">
      <Button type="submit" variant="ghost" className="text-[15px] font-medium">
        Se déconnecter
      </Button>
    </form>
  )
}

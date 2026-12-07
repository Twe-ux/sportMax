import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// Adapté à la maquette : zones tactiles de 44 px minimum, un seul accent.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground active:bg-primary/90",
        outline:
          "border border-border bg-card text-foreground active:bg-muted",
        accent: "border border-border bg-card text-primary active:bg-muted",
        ink: "bg-ink text-ink-foreground active:bg-ink/90",
        onInk: "bg-ink-accent text-[#0e141b] active:bg-ink-accent/90",
        ghost: "text-muted-foreground active:bg-muted",
        link: "text-primary underline underline-offset-4",
      },
      size: {
        default: "min-h-11 px-3.5 text-base",
        lg: "min-h-[52px] rounded-lg px-4 text-[17px]",
        md: "min-h-12 rounded-lg px-4 text-[17px]",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

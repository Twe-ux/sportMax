import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// Boutons en pilule, zones tactiles de 44 px minimum.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground active:bg-primary/90",
        outline: "bg-muted text-foreground active:bg-input",
        accent: "border-[1.5px] border-primary text-primary active:bg-primary/10",
        ink: "bg-muted text-foreground active:bg-input",
        onInk: "bg-ink-accent text-primary-foreground active:bg-ink-accent/90",
        nutrition: "border-[1.5px] border-nutrition text-nutrition active:bg-nutrition/10",
        danger: "bg-destructive/12 text-destructive active:bg-destructive/20",
        ghost: "text-muted-foreground active:bg-muted",
        link: "text-primary underline underline-offset-4",
      },
      size: {
        default: "min-h-11 px-3.5 text-base",
        lg: "min-h-[52px] px-5 text-[17px]",
        md: "min-h-12 px-5 text-[17px]",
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

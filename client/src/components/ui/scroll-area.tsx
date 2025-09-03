import * as React from "react"
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area"

import { cn } from "@/lib/utils"

const ScrollArea = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root>
>(({ className, children, ...props }, ref) => (
  <ScrollAreaPrimitive.Root
    ref={ref}
    className={cn(
      "relative overflow-hidden glass-card",
      "backdrop-filter backdrop-blur-[10px]",
      "border border-white/10",
      "shadow-[0_8px_25px_rgba(0,0,0,0.3)]",
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.Viewport className="h-full w-full rounded-[inherit]">
      {children}
    </ScrollAreaPrimitive.Viewport>
    <ScrollBar />
    <ScrollAreaPrimitive.Corner className="bg-transparent" />
  </ScrollAreaPrimitive.Root>
))
ScrollArea.displayName = ScrollAreaPrimitive.Root.displayName

const ScrollBar = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
>(({ className, orientation = "vertical", ...props }, ref) => (
  <ScrollAreaPrimitive.ScrollAreaScrollbar
    ref={ref}
    orientation={orientation}
    className={cn(
      "flex touch-none select-none transition-all duration-300 ease-out",
      "backdrop-filter backdrop-blur-[10px]",
      "hover:backdrop-blur-[12px]",
      orientation === "vertical" &&
        "h-full w-3 border-l border-l-white/5 p-[2px] hover:w-4",
      orientation === "horizontal" &&
        "h-3 flex-col border-t border-t-white/5 p-[2px] hover:h-4",
      "bg-gradient-to-r from-white/5 to-white/10",
      "hover:from-white/10 hover:to-white/15",
      "shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]",
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.ScrollAreaThumb 
      className={cn(
        "relative flex-1 rounded-full transition-all duration-200",
        "bg-gradient-to-r from-white/20 to-white/30",
        "hover:from-white/30 hover:to-white/40",
        "border border-white/10",
        "shadow-[0_2px_8px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.2)]",
        "hover:shadow-[0_4px_12px_rgba(255,255,255,0.1),inset_0_1px_0_rgba(255,255,255,0.3)]",
        "before:content-[''] before:absolute before:inset-0 before:rounded-full",
        "before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent",
        "before:opacity-0 hover:before:opacity-100 before:transition-opacity before:duration-300"
      )} 
    />
  </ScrollAreaPrimitive.ScrollAreaScrollbar>
))
ScrollBar.displayName = ScrollAreaPrimitive.ScrollAreaScrollbar.displayName

export { ScrollArea, ScrollBar }

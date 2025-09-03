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
      "relative overflow-hidden",
      "bg-gradient-to-br from-black/40 via-gray-900/60 to-black/50",
      "backdrop-filter backdrop-blur-[12px]",
      "border border-white/20",
      "shadow-[0_8px_25px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)]",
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
      "backdrop-filter backdrop-blur-[15px]",
      "hover:backdrop-blur-[20px]",
      orientation === "vertical" &&
        "h-full w-4 border-l border-l-white/20 p-[3px] hover:w-5",
      orientation === "horizontal" &&
        "h-4 flex-col border-t border-t-white/20 p-[3px] hover:h-5",
      "bg-gradient-to-r from-gray-800/60 via-gray-700/70 to-gray-800/60",
      "hover:from-gray-700/70 hover:to-gray-600/80",
      "shadow-[inset_0_2px_4px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.2)]",
      "border-r border-r-white/10",
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.ScrollAreaThumb 
      className={cn(
        "relative flex-1 rounded-full transition-all duration-200",
        "bg-gradient-to-br from-gray-300/80 via-white/90 to-gray-400/70",
        "hover:from-white/95 hover:via-gray-100 hover:to-gray-300/80",
        "border-2 border-white/30",
        "shadow-[0_3px_12px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.4),inset_0_-1px_2px_rgba(0,0,0,0.2)]",
        "hover:shadow-[0_5px_20px_rgba(255,255,255,0.2),inset_0_3px_6px_rgba(255,255,255,0.5),inset_0_-2px_4px_rgba(0,0,0,0.3)]",
        "before:content-[''] before:absolute before:inset-[2px] before:rounded-full",
        "before:bg-gradient-to-br before:from-white/40 before:via-transparent before:to-white/20",
        "before:opacity-0 hover:before:opacity-100 before:transition-opacity before:duration-300",
        "after:content-[''] after:absolute after:top-[3px] after:left-[30%] after:w-[40%] after:h-[2px]",
        "after:bg-gradient-to-r after:from-transparent after:via-white/60 after:to-transparent",
        "after:rounded-full after:opacity-70 hover:after:opacity-90"
      )} 
    />
  </ScrollAreaPrimitive.ScrollAreaScrollbar>
))
ScrollBar.displayName = ScrollAreaPrimitive.ScrollAreaScrollbar.displayName

export { ScrollArea, ScrollBar }

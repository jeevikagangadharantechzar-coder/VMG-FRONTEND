//  Small class-name combiner. Falsy values are dropped so conditional
//  Tailwind classes stay readable at the call site.
//  Usage: cn("base", isActive && "active", className)

export function cn(...values) {
  return values.flat(Infinity).filter(Boolean).join(" ");
}

import { cn } from "../../lib/cn";

/** Deterministic colour so the same person always gets the same fallback tint. */
const TINTS = [
  "bg-brand-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-sky-600",
  "bg-violet-800",
];

function tintFor(seed = "") {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  return TINTS[hash % TINTS.length];
}

export function initialsOf(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SIZES = {
  xs: "size-7 text-[10px]",
  sm: "size-9 text-xs",
  md: "size-11 text-sm",
  lg: "size-14 text-base",
  xl: "size-20 text-xl",
  "2xl": "size-28 text-3xl",
};

export function Avatar({ name, src, size = "md", className, ring, online }) {
  const label = name || "User";
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      {src ? (
        <img
          src={src}
          alt={label}
          className={cn(
            "rounded-full object-cover bg-ink-100",
            SIZES[size],
            ring && "ring-2 ring-white",
          )}
          loading="lazy"
        />
      ) : (
        <span
          aria-label={label}
          className={cn(
            "rounded-full grid place-items-center text-white font-display font-extrabold",
            SIZES[size],
            tintFor(label),
            ring && "ring-2 ring-white",
          )}
        >
          {initialsOf(label)}
        </span>
      )}
      {online !== undefined && (
        <span
          className={cn(
            "absolute bottom-0 right-0 size-3 rounded-full ring-2 ring-white",
            online ? "bg-success" : "bg-ink-300",
          )}
          title={online ? "Online" : "Offline"}
        />
      )}
    </span>
  );
}

/** Overlapping stack — used for "joined by" rows and social proof. */
export function AvatarStack({ people = [], size = "sm", max = 4 }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <div className="flex items-center">
      {shown.map((p, i) => (
        <Avatar
          key={p.id || i}
          name={p.full_name || p.name}
          src={p.avatar_url}
          size={size}
          ring
          className={i > 0 ? "-ml-2.5" : ""}
        />
      ))}
      {rest > 0 && (
        <span className="-ml-2.5 size-9 rounded-full bg-ink-200 text-ink-700 ring-2 ring-white grid place-items-center text-xs font-bold">
          +{rest}
        </span>
      )}
    </div>
  );
}

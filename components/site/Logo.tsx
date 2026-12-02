import { cn } from "@/lib/format";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
        <rect width="32" height="32" rx="10" fill={light ? "#ffffff" : "#1450E0"} />
        <path
          d="M16 6.2c2.2 2.4 3.5 4.8 3.8 7.6.2 1.8-1.4 3.3-3.8 3.3s-4-1.5-3.8-3.3c.3-2.8 1.6-5.2 3.8-7.6z"
          fill={light ? "#1450E0" : "#ffffff"}
        />
        <circle cx="16" cy="11.4" r="1.25" fill={light ? "#ffffff" : "#1450E0"} />
        <path d="M11.6 16.2 8.8 20.4c1.7-.3 2.9 0 3.6.8" fill={light ? "#8EB4FF" : "#B9D0FF"} />
        <path d="M20.4 16.2 23.2 20.4c-1.7-.3-2.9 0-3.6.8" fill={light ? "#8EB4FF" : "#B9D0FF"} />
        <path d="M14.3 18.8c.4 1.8.9 3 1.7 4.2.8-1.2 1.3-2.4 1.7-4.2" fill="#F6C453" />
      </svg>
      <span className={cn("text-[1.35rem] font-extrabold tracking-[-0.045em]", light ? "text-white" : "text-[#1450E0]")}>
        pennyrocket
      </span>
    </span>
  );
}

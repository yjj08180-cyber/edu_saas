import { clsx } from "clsx";

export function Badge({ children, tone = "neutral", className }: {
  children: React.ReactNode;
  tone?: "neutral" | "critical" | "success" | "attention" | "purple" | "blue";
  className?: string;
}) {
  return (
    <span className={clsx(
      "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap",
      tone === "neutral" && "bg-soft text-steel",
      tone === "critical" && "bg-red-50 text-critical",
      tone === "success" && "bg-green-50 text-success",
      tone === "attention" && "bg-amber-50 text-attention",
      tone === "purple" && "bg-purple-50 text-purple",
      tone === "blue" && "bg-blue-50 text-primary-deep",
      className,
    )}>{children}</span>
  );
}

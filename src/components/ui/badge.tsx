import { clsx } from "clsx";

export function Badge({ children, tone = "neutral", className }: {
  children: React.ReactNode;
  tone?: "neutral" | "critical" | "success" | "attention" | "purple" | "blue" | "promo";
  className?: string;
}) {
  return (
    <span className={clsx(
      // max-w-full + truncate: 사용자가 입력한 태그·업무 유형이 배지로 들어오므로
      // 긴 문자열이 컨테이너를 밀어내지 않게 자른다. whitespace-nowrap만으로는
      // 줄바꿈을 막을 뿐 넘침을 막지 못했다.
      "inline-flex max-w-full items-center truncate rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap",
      tone === "neutral" && "bg-soft text-steel",
      tone === "critical" && "bg-tint-critical text-on-critical",
      tone === "success" && "bg-tint-success text-on-success",
      tone === "attention" && "bg-tint-attention text-on-attention",
      tone === "purple" && "bg-tint-purple text-purple",
      tone === "blue" && "bg-tint-blue text-primary-deep",
      tone === "promo" && "bg-tint-promo text-on-attention",
      className,
    )}>{children}</span>
  );
}

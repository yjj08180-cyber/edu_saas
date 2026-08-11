import { clsx } from "clsx";
import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "buy";
  size?: "sm" | "md" | "lg";
}

export function Button({ className, variant = "primary", size = "md", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-bold transition disabled:cursor-not-allowed disabled:opacity-45",
        size === "sm" && "px-3.5 py-2 text-xs",
        size === "md" && "px-5 py-2.5 text-sm",
        size === "lg" && "px-6 py-3.5 text-sm",
        variant === "primary" && "bg-deep text-white hover:bg-ink",
        variant === "secondary" && "border border-line bg-white text-deep hover:bg-soft",
        variant === "ghost" && "bg-soft text-deep hover:bg-line",
        variant === "danger" && "bg-critical text-white hover:brightness-90",
        variant === "buy" && "bg-primary text-white hover:bg-primary-deep",
        className,
      )}
      {...props}
    />
  );
}

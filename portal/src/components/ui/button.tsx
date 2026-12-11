import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-button)] text-[13.5px] font-semibold transition-[background-color,color,box-shadow,transform] duration-[150ms] ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] shadow-[var(--shadow-card)]",
        lime: "bg-[var(--lime)] text-[var(--on-lime)] hover:bg-[var(--lime-2)]",
        outline:
          "bg-[var(--card)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line-2)] hover:bg-[var(--card-2)]",
        secondary:
          "bg-[var(--card-2)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)] hover:bg-[var(--solid-2)]",
        ghost:
          "text-[var(--ink-2)] hover:bg-[var(--card-2)] hover:text-[var(--ink)]",
        bay: "dv-dark-surface bg-[var(--rail)] text-[var(--on-rail)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] hover:bg-[#232720]",
        glass:
          "dv-dark-surface bg-white/10 text-[var(--on-night)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)] hover:bg-white/15",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-[12.5px]",
        lg: "h-11 px-5 text-[14px]",
        pill: "h-11 rounded-full px-5 text-[13.5px]",
        icon: "h-10 w-10 rounded-full p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

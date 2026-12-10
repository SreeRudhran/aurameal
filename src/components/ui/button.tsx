import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-[15px] font-semibold transition-all active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-text-primary/40",
  {
    variants: {
      variant: {
        primary: "bg-text-primary text-bg shadow-sm hover:opacity-90",
        accent: "bg-calories text-text-on-accent shadow-sm hover:opacity-90",
        secondary: "bg-surface-2 text-text-primary hover:bg-surface-2/70",
        ghost: "bg-transparent text-text-primary hover:bg-surface-2",
        outline: "border border-border bg-transparent text-text-primary hover:bg-surface-2",
      },
      size: {
        default: "h-12 px-5",
        sm: "h-9 px-4 text-sm rounded-full",
        lg: "h-14 px-6 text-base",
        icon: "h-11 w-11 rounded-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

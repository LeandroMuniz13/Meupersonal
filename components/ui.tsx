"use client";

import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { useEffect, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-3xl border border-zinc-800 bg-zinc-900/60", className)} {...props} />;
}

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success";

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" | "icon" }) {
  const variants: Record<Variant, string> = {
    primary: "bg-lime-400 text-zinc-950 hover:bg-lime-300",
    secondary: "bg-zinc-800 text-zinc-100 hover:bg-zinc-700",
    ghost: "bg-transparent text-zinc-300 hover:bg-zinc-800",
    danger: "border border-red-900 bg-red-950/60 text-red-200 hover:bg-red-900/60",
    success: "bg-emerald-600 text-white hover:bg-emerald-500"
  };
  const sizes = {
    sm: "h-8 px-3 text-xs rounded-xl",
    md: "h-10 px-4 text-sm rounded-2xl",
    lg: "h-12 px-5 text-base rounded-2xl",
    icon: "h-9 w-9 rounded-xl"
  };
  return (
    <button
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 text-center font-semibold leading-tight transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200",
        className
      )}
    >
      {children}
    </span>
  );
}

export const modalidadeCor: Record<string, string> = {
  musculacao: "border-white/10 bg-black/60 text-lime-300 backdrop-blur",
  calistenia: "border-white/10 bg-black/60 text-emerald-300 backdrop-blur",
  mobilidade: "border-white/10 bg-black/60 text-sky-300 backdrop-blur",
  cardio: "border-white/10 bg-black/60 text-amber-300 backdrop-blur"
};

export function Modal({
  open,
  onClose,
  title,
  children,
  wide
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] !mt-0 overflow-y-auto bg-black/75 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        tabIndex={-1}
        ref={(el) => {
          // leva o foco para dentro do diálogo ao abrir (leitor de tela e teclado)
          if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
        }}
        className={cn("outline-none",
          "relative mx-auto min-h-full w-full bg-[#0c0c0f] animate-slide-up sm:my-6 sm:min-h-0 sm:rounded-3xl sm:border sm:border-zinc-800",
          wide ? "max-w-5xl" : "max-w-xl"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-zinc-900 bg-[#0c0c0f]/95 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur sm:rounded-t-3xl sm:pt-3">
          <div className="line-clamp-2 min-w-0 font-display text-base font-semibold leading-snug text-zinc-100">{title}</div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar" className="h-11 w-11">
            <X className="h-5 w-5" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-zinc-800 px-6 py-10 text-center">
      <div className="mb-3 text-zinc-500">{icon}</div>
      <p className="font-bold text-zinc-300">{title}</p>
      {children && <div className="mt-1 text-sm text-zinc-400">{children}</div>}
    </div>
  );
}

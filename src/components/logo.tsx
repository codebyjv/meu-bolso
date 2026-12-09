import { cn } from "@/lib/utils";

/**
 * Marca do Meu Bolso: uma cédula estilizada com cantos de grade suíça.
 * O traço herda a cor do texto para funcionar tanto no papel quanto no
 * bloco invertido.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 32"
      role="img"
      aria-label="Meu Bolso"
      className={cn("h-8 w-12", className)}
      fill="none"
    >
      <rect x="1.25" y="1.25" width="45.5" height="29.5" stroke="currentColor" strokeWidth="2.5" />
      <path d="M1.25 8.5h6.5M40.25 23.5h6.5" stroke="currentColor" strokeWidth="2.5" />
      <path
        d="M12 22V10l5 6 5-6v12"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path d="M30 10h6M30 16h6M30 22h3" stroke="currentColor" strokeWidth="2.5" />
      <rect x="21" y="25" width="2" height="2" fill="currentColor" />
    </svg>
  );
}

export function Logo({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark
        className={cn(
          "h-8 w-12 shrink-0",
          inverted ? "text-paper" : "text-ink",
        )}
      />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.05rem] font-bold uppercase tracking-[0.08em]">
          Meu Bolso
        </span>
        <span
          className={cn(
            "mt-1 font-mono text-[0.5rem] tracking-[0.28em]",
            inverted ? "text-paper/70" : "text-ink/60",
          )}
        >
          CONTROLE / PAPEL
        </span>
      </span>
    </span>
  );
}

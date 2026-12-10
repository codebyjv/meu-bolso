"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Terminal } from "lucide-react";

import { Dialog } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  quickEntryAction,
  type QuickEntryResult,
} from "@/server/actions/quick-entry";

export const OPEN_QUICK_ENTRY_EVENT = "meubolso:quick-entry";

const EXAMPLES = [
  "-42,50 almoço pix",
  "-18,90 uber",
  "+1200 freela site",
  "-89,90 mercado",
];

export function QuickCommandBar() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [raw, setRaw] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [result, setResult] = React.useState<QuickEntryResult | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    const onOpenEvent = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_QUICK_ENTRY_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_QUICK_ENTRY_EVENT, onOpenEvent);
    };
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending || !raw.trim()) return;
    setPending(true);
    try {
      const response = await quickEntryAction(raw);
      setResult(response);
      if (response.status === "success") {
        setRaw("");
        router.refresh();
      }
    } catch {
      setResult({ status: "error", message: "Não foi possível carimbar agora" });
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group flex w-full items-center gap-3 border-2 border-ink bg-paper-raised px-3 py-2 text-left hard-shadow-sm",
          "transition-transform hover:-translate-y-0.5",
        )}
        aria-label="Abrir comando rápido (Ctrl K)"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-ink bg-ink text-paper">
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink/60">
          <span className="text-ink/35">&gt; </span>
          lançar <span className="text-ink">-42,50 almoço pix</span>
          <span className="command-caret" aria-hidden="true" />
        </span>
        <kbd className="hidden shrink-0 border-2 border-ink px-1.5 py-0.5 font-mono text-[0.625rem] font-bold tracking-wider sm:inline">
          CTRL K
        </kbd>
      </button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Comando rápido"
        description="Digite o valor com sinal e a descrição. O carimbo cai direto no extrato."
        className="max-w-2xl border-2 border-ink bg-paper-raised p-0 shadow-hard-lg"
      >
        <form onSubmit={submit} className="space-y-4">
          <div className="border-2 border-ink bg-paper">
            <div className="flex items-center gap-2 border-b-2 border-ink bg-ink px-3 py-1.5 text-paper">
              <span className="font-mono text-[0.625rem] font-bold tracking-[0.2em]">
                MEUBOLSO://LANÇAR
              </span>
              <span className="ml-auto font-mono text-[0.625rem] opacity-70">
                {pending ? "PROCESSANDO" : "PRONTO"}
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-3">
              <span className="font-mono text-sm font-bold text-ink/50" aria-hidden="true">
                &gt;
              </span>
              <input
                ref={inputRef}
                value={raw}
                onChange={(event) => setRaw(event.target.value)}
                placeholder="-42,50 almoço pix"
                aria-label="Comando de lançamento"
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent font-mono text-sm text-ink outline-none placeholder:text-ink/30"
              />
              <button
                type="submit"
                disabled={pending}
                className="flex items-center gap-1.5 border-2 border-ink bg-ink px-2.5 py-1.5 font-mono text-[0.65rem] font-bold uppercase tracking-wider text-paper disabled:opacity-50"
              >
                <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                Carimbar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  setRaw(example);
                  setResult(null);
                  inputRef.current?.focus();
                }}
                className="border border-dashed border-ink/50 px-2 py-1 font-mono text-[0.65rem] text-ink/70 hover:border-ink hover:text-ink"
              >
                {example}
              </button>
            ))}
          </div>

          {result ? (
            result.status === "success" && result.entry ? (
              <div className="border-2 border-ink bg-paper-raised p-3 shadow-hard-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[0.625rem] uppercase tracking-[0.2em] text-stamp-green">
                      [PAGO // OK]
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold">
                      {result.entry.description}
                    </p>
                    <p className="font-mono text-[0.65rem] text-ink/60">
                      {new Date(result.entry.dateISO).toLocaleDateString("pt-BR", {
                        timeZone: "UTC",
                      })}
                      {result.entry.categoryName
                        ? ` · ${result.entry.categoryName}`
                        : " · sem categoria"}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 font-mono text-base font-bold",
                      result.entry.kind === "INCOME"
                        ? "text-stamp-green"
                        : "text-stamp-red",
                    )}
                  >
                    {result.entry.kind === "INCOME" ? "+" : "-"}
                    {formatBRL(result.entry.amountCents)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="border-2 border-stamp-red bg-stamp-red/10 px-3 py-2 font-mono text-xs text-stamp-red">
                {result.message}
              </p>
            )
          ) : (
            <p className="font-mono text-[0.65rem] leading-relaxed text-ink/50">
              Sinal negativo = saída · positivo = entrada.
              <br />
              A categoria é sugerida pelas suas regras.
            </p>
          )}
        </form>
      </Dialog>
    </>
  );
}

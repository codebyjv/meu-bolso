"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Delete, X } from "lucide-react";

import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { quickEntryAction } from "@/server/actions/quick-entry";

export const OPEN_KEYPAD_EVENT = "meubolso:keypad";

export interface MobileCategory {
  id: string;
  name: string;
  kind: "INCOME" | "EXPENSE";
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0"];

function amountToRaw(display: string, negative: boolean) {
  const normalized = display.replace(/\./g, "").replace(",", ".");
  const value = Number(normalized || "0");
  return `${negative ? "-" : "+"}${value.toFixed(2).replace(".", ",")}`;
}

export function MobileKeypad({ categories }: { categories: MobileCategory[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [display, setDisplay] = React.useState("0");
  const [negative, setNegative] = React.useState(true);
  const [description, setDescription] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<string | undefined>(() =>
    categories.find((category) => category.kind === "EXPENSE")?.id,
  );
  const [pending, setPending] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener(OPEN_KEYPAD_EVENT, handler);
    return () => window.removeEventListener(OPEN_KEYPAD_EVENT, handler);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  const visibleCategories = categories.filter(
    (category) => category.kind === (negative ? "EXPENSE" : "INCOME"),
  );

  const press = (key: string) => {
    setFeedback(null);
    setDisplay((current) => {
      if (key === ",") {
        return current.includes(",") ? current : `${current},`;
      }
      if (current === "0") return key;
      if (current.replace(",", "").length >= 9) return current;
      return `${current}${key}`;
    });
  };

  const backspace = () => {
    setFeedback(null);
    setDisplay((current) => {
      if (current.length <= 1) return "0";
      return current.slice(0, -1);
    });
  };

  const valueCents = React.useMemo(() => {
    const value = Number(display.replace(",", ".") || "0");
    return Math.round((Number.isFinite(value) ? value : 0) * 100);
  }, [display]);

  const submit = async () => {
    if (pending) return;
    if (valueCents <= 0) {
      setFeedback({ tone: "error", text: "Digite um valor maior que zero" });
      return;
    }
    setPending(true);
    try {
      const raw = `${amountToRaw(display, negative)} ${
        description.trim() || "Lançamento rápido"
      }`;
      const response = await quickEntryAction(raw, categoryId);
      if (response.status === "success") {
        setFeedback({ tone: "ok", text: "Carimbado no extrato" });
        setDisplay("0");
        setDescription("");
        router.refresh();
        window.setTimeout(() => setOpen(false), 900);
      } else {
        setFeedback({ tone: "error", text: response.message });
      }
    } catch {
      setFeedback({ tone: "error", text: "Falha ao carimbar" });
    } finally {
      setPending(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden">
      <button
        type="button"
        aria-label="Fechar teclado"
        className="absolute inset-0 bg-ink/40"
        onClick={() => setOpen(false)}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Lançamento rápido"
        className="relative z-10 max-h-[92vh] overflow-y-auto border-t-2 border-ink bg-paper pb-[calc(1rem+env(safe-area-inset-bottom))] hard-shadow-lg"
      >
        <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-4 py-2 text-paper">
          <span className="font-mono text-[0.625rem] font-bold tracking-[0.22em]">
            CAIXA // LANÇAR
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fechar"
            className="p-1"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-4 pt-4">
          <div className="border-2 border-ink bg-paper-raised p-3 hard-shadow-sm">
            <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink/55">
              Valor
            </p>
            <p
              className={cn(
                "mt-1 font-mono text-3xl font-bold tracking-tight",
                negative ? "text-stamp-red" : "text-stamp-green",
              )}
              aria-live="polite"
            >
              {negative ? "-" : "+"} R$ {display}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              data-active={negative}
              onClick={() => {
                setNegative(true);
                setCategoryId(categories.find((c) => c.kind === "EXPENSE")?.id);
              }}
              className="stamp-select flex-1 px-2 py-2"
            >
              - Saída
            </button>
            <button
              type="button"
              data-active={!negative}
              onClick={() => {
                setNegative(false);
                setCategoryId(categories.find((c) => c.kind === "INCOME")?.id);
              }}
              className="stamp-select flex-1 px-2 py-2"
            >
              + Entrada
            </button>
          </div>

          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Descrição: almoço, uber, salário..."
            aria-label="Descrição do lançamento"
            className="h-11 w-full border-2 border-ink bg-paper-raised px-3 font-mono text-sm outline-none placeholder:text-ink/35"
          />

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {visibleCategories.map((category) => (
              <button
                key={category.id}
                type="button"
                data-active={categoryId === category.id}
                onClick={() => setCategoryId(category.id)}
                className="stamp-select shrink-0 px-2 py-1.5"
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => press(key)}
                className="mech-key h-12 font-mono text-lg font-bold"
                aria-label={key === "," ? "vírgula" : key}
              >
                {key}
              </button>
            ))}
            <button
              type="button"
              onClick={backspace}
              className="mech-key flex h-12 items-center justify-center"
              aria-label="Apagar"
            >
              <Delete className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="flex h-12 w-full items-center justify-center border-2 border-ink bg-ink font-mono text-xs font-bold uppercase tracking-[0.2em] text-paper disabled:opacity-50"
          >
            {pending ? "Carimbando..." : "Carimbar no extrato"}
          </button>

          {feedback ? (
            <p
              className={cn(
                "text-center font-mono text-[0.65rem] uppercase tracking-wider",
                feedback.tone === "ok" ? "text-stamp-green" : "text-stamp-red",
              )}
              role="status"
            >
              {feedback.text}
            </p>
          ) : (
            <p className="text-center font-mono text-[0.625rem] text-ink/45">
              {valueCents > 0 ? `Total ${formatBRL(valueCents)}` : "Toque nos números"}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

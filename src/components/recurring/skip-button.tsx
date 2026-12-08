"use client";

import { useActionState } from "react";
import { SkipForward } from "lucide-react";

import { Button } from "@/components/ui";
import { IDLE_STATE } from "@/server/action-state";
import { skipNextRecurringAction } from "@/server/actions/recurring";

export function SkipButton({
  ruleId,
  nextDateLabel,
}: {
  ruleId: string;
  nextDateLabel: string;
}) {
  const [state, formAction, pending] = useActionState(
    skipNextRecurringAction,
    IDLE_STATE,
  );

  return (
    <div className="flex flex-col items-start gap-1">
      <form action={formAction}>
        <input type="hidden" name="id" value={ruleId} />
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={pending}
          title={`Pular a ocorrência de ${nextDateLabel}`}
        >
          <SkipForward className="h-4 w-4" aria-hidden="true" />
          {pending ? "Pulando..." : "Pular próxima"}
        </Button>
      </form>
      {state.status === "error" ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}
    </div>
  );
}

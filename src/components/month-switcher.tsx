import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buttonVariants } from "@/components/ui";
import { monthLabel, shiftMonth } from "@/server/queries";

export function MonthSwitcher({
  month,
  basePath,
  extraParams = {},
}: {
  month: string;
  basePath: string;
  extraParams?: Record<string, string | undefined>;
}) {
  const buildHref = (target: string) => {
    const params = new URLSearchParams();
    params.set("mes", target);
    for (const [key, value] of Object.entries(extraParams)) {
      if (value) params.set(key, value);
    }
    return `${basePath}?${params.toString()}`;
  };

  return (
    <div className="flex items-center gap-2">
      <Link
        href={buildHref(shiftMonth(month, -1))}
        aria-label="Mês anterior"
        className={buttonVariants("outline", "icon")}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </Link>
      <span className="min-w-40 text-center text-sm font-medium capitalize">
        {monthLabel(month)}
      </span>
      <Link
        href={buildHref(shiftMonth(month, 1))}
        aria-label="Próximo mês"
        className={buttonVariants("outline", "icon")}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

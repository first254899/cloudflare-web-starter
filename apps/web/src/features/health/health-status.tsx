import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fetchHealth } from "./api";

export function HealthStatus() {
  const query = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    retry: false,
  });
  const label = query.isFetching
    ? "Checking API…"
    : query.isError
      ? "API unavailable"
      : "API online";

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p className="flex items-center gap-2.5 font-medium" role="status">
        <span
          aria-hidden="true"
          className={cn(
            "size-2.5 rounded-full bg-amber-500",
            query.isError && !query.isFetching && "bg-red-500",
            query.isSuccess && !query.isFetching && "bg-emerald-500",
          )}
        />
        {label}
      </p>
      <Button
        variant="outline"
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        <RefreshCw aria-hidden="true" />
        {query.isError ? "Retry" : "Check again"}
      </Button>
    </div>
  );
}

"use client";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

// Zod validates the backend response shape before the UI trusts it.
const Health = z.object({ status: z.literal("ok"), service: z.string() });
const Config = z.object({ configured: z.record(z.string(), z.boolean()) });

async function fetchStatus() {
  const [h, c] = await Promise.all([fetch(`${API}/health`), fetch(`${API}/health/config`)]);
  return { health: Health.parse(await h.json()), config: Config.parse(await c.json()) };
}

export function BackendStatus() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["backend-status"], queryFn: fetchStatus });
  return (
    <div className="space-y-3" data-testid="backend-status">
      <div className="flex items-center gap-2 text-sm">
        {isLoading && <Loader2 className="size-4 animate-spin" />}
        {data && <CheckCircle2 className="size-4 text-green-600" />}
        {isError && <XCircle className="size-4 text-red-600" />}
        <span>
          FastAPI at <code>{API}</code>: {data ? "reachable" : isError ? "not running" : "checking…"}
        </span>
      </div>
      {data && (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(data.config.configured).map(([k, v]) => (
            <Badge key={k} variant={v ? "default" : "outline"}>
              {k}: {v ? "credentials set" : "waiting"}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

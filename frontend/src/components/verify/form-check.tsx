"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";

// Library check only: React Hook Form + Zod validation. Submits nowhere.
const schema = z.object({
  ticker: z.string().regex(/^[A-Z.]{1,6}$/, "1-6 capital letters"),
});
type Values = z.infer<typeof schema>;

export function FormCheck() {
  const [ok, setOk] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) });
  return (
    <form onSubmit={handleSubmit((v) => setOk(v.ticker))} className="flex items-start gap-2" data-testid="form-check">
      <div>
        <input {...register("ticker")} placeholder="e.g. AAPL" className="h-9 rounded-md border px-3 text-sm" />
        {formState.errors.ticker && <p className="mt-1 text-xs text-red-600">{formState.errors.ticker.message}</p>}
        {ok && <p className="mt-1 text-xs text-green-700">Validated locally: {ok}</p>}
      </div>
      <Button type="submit" size="sm">Validate</Button>
    </form>
  );
}

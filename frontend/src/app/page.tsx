import { Anchor } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BackendStatus } from "@/components/verify/backend-status";
import { FormCheck } from "@/components/verify/form-check";
import { SampleChart } from "@/components/verify/sample-chart";
import { StackTable } from "@/components/verify/stack-table";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <header className="flex items-center gap-3">
        <Anchor className="size-7" />
        <div>
          <h1 className="text-2xl font-semibold">Anchorline Capital</h1>
          <p className="text-sm text-muted-foreground">Phase 1 - environment verification page (not the product)</p>
        </div>
      </header>
      <Card>
        <CardHeader><CardTitle>Backend connection</CardTitle><CardDescription>Start the FastAPI server to see this turn green.</CardDescription></CardHeader>
        <CardContent><BackendStatus /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Recharts render test</CardTitle><CardDescription>Placeholder values, not market data.</CardDescription></CardHeader>
        <CardContent><SampleChart /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Form test (React Hook Form + Zod)</CardTitle><CardDescription>Validates in the browser only.</CardDescription></CardHeader>
        <CardContent><FormCheck /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Frontend stack (TanStack Table test)</CardTitle></CardHeader>
        <CardContent><StackTable /></CardContent>
      </Card>
    </main>
  );
}

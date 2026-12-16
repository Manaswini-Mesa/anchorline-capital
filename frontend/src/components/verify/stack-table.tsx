"use client";
import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";

// TanStack Table v9 API (useTable + tableFeatures). Static rows - verifies the library only.
type Row = { layer: string; tool: string };
const data: Row[] = [
  { layer: "Framework", tool: "Next.js (App Router) + React + TypeScript" },
  { layer: "Styling", tool: "Tailwind CSS + shadcn/ui" },
  { layer: "Charts", tool: "Recharts" },
  { layer: "Tables", tool: "TanStack Table v9" },
  { layer: "Icons", tool: "Lucide" },
  { layer: "Data fetching", tool: "TanStack Query + Zod response validation" },
  { layer: "Forms", tool: "React Hook Form + Zod" },
  { layer: "Testing", tool: "Playwright (e2e smoke test)" },
  { layer: "Data", tool: "Supabase JS SDK (not connected yet)" },
];
const features = tableFeatures({});
const helper = createColumnHelper<typeof features, Row>();
const columns = helper.columns([
  helper.accessor("layer", { header: "Layer" }),
  helper.accessor("tool", { header: "Tool" }),
]);

export function StackTable() {
  const table = useTable({ features, columns, data });
  return (
    <table className="w-full text-sm">
      <thead>
        {table.getHeaderGroups().map((group) => (
          <tr key={group.id} className="border-b text-left text-muted-foreground">
            {group.headers.map((header) => (
              <th key={header.id} className="py-2 font-medium">
                {header.isPlaceholder ? null : <table.FlexRender header={header} />}
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr key={row.id} className="border-b last:border-0">
            {row.getAllCells().map((cell) => (
              <td key={cell.id} className="py-2"><table.FlexRender cell={cell} /></td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

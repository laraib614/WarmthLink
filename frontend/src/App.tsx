import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function StarterShell() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <span className="font-heading text-xl font-bold tracking-tight">WarmthLink</span>
          <span className="rounded-full bg-amber/20 px-3 py-1 text-xs font-medium text-amber">
            Festive Warmth Starter
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-12">
        <Card>
          <CardHeader>
            <CardTitle>WarmthLink Frontend Foundation Ready</CardTitle>
            <CardDescription>
              Tailwind v4, Festive Warmth theme tokens, shadcn/ui primitives, TypeScript contracts,
              and stubbed TanStack Query hooks are configured on main.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Team members can now branch off <code>main</code> and build independently without
            package or theme conflicts.
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<StarterShell />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

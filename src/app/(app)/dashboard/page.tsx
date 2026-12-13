import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Panom" };

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Panom</h1>
        <p className="text-sm text-muted-foreground">Sana atanan işler ve özetler burada görünecek.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {["Bana atananlar", "Yaklaşan tarihler", "Son etkinlikler"].map((title) => (
          <Card key={title}>
            <CardHeader>
              <CardTitle>{title}</CardTitle>
              <CardDescription>Yakında</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}

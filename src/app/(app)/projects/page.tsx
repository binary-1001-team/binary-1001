import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Projeler" };

export default function ProjectsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Projeler</h1>
        <p className="text-sm text-muted-foreground">Tüm projelerin burada listelenecek.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Henüz proje yok</CardTitle>
          <CardDescription>Bu ekran sonraki sprintte doldurulacak.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-40 rounded-lg border border-dashed" />
        </CardContent>
      </Card>
    </div>
  );
}

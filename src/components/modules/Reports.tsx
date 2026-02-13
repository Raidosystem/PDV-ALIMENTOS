import { ChartBar } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Reports() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Relatórios</h1>
        <p className="text-muted-foreground mt-1">
          Análises e relatórios gerenciais
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ChartBar size={24} />
            Relatórios e Análises
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-12">
          <ChartBar size={64} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Módulo de relatórios e indicadores
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

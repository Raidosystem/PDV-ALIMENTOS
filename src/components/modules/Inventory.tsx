import { Package } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function Inventory() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Estoque</h1>
        <p className="text-muted-foreground mt-1">
          Controle de entradas, saídas e vencimentos
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package size={24} />
            Gestão de Estoque
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-12">
          <Package size={64} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-4">
            Módulo de controle de estoque com FEFO e gestão de lotes
          </p>
          <Button variant="outline">
            Registrar Entrada
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

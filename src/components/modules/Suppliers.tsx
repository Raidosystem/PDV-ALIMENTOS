import { ShoppingBag } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Suppliers() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Fornecedores</h1>
        <p className="text-muted-foreground mt-1">
          Gestão de fornecedores e pedidos de compra
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingBag size={24} />
            Fornecedores
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-12">
          <ShoppingBag size={64} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Módulo de gestão de fornecedores
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

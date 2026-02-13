import { Receipt } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Financial() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Financeiro</h1>
        <p className="text-muted-foreground mt-1">
          Contas a pagar, receber e fluxo de caixa
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt size={24} />
            Gestão Financeira
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-12">
          <Receipt size={64} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Módulo de gestão financeira e contas
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

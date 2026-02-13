import { CreditCard } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function CashRegisterModule() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Caixa</h1>
        <p className="text-muted-foreground mt-1">
          Abertura, fechamento e controle de caixa
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard size={24} />
            Gestão de Caixa
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-12">
          <CreditCard size={64} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Módulo de controle de caixa e operações financeiras
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

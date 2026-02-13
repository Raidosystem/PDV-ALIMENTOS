import { Gear } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SettingsModule() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground mt-1">
          Configurações do sistema e integrações
        </p>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gear size={24} />
            Configurações do Sistema
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-12">
          <Gear size={64} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Configurações de loja, usuários, dispositivos e integrações
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

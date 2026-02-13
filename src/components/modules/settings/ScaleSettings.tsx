import { useKV } from '@github/spark/hooks';
import { Scales, NumberZero, CheckCircle } from '@phosphor-icons/react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export default function ScaleSettings() {
  const [autoTareEnabled, setAutoTareEnabled] = useKV<boolean>('scale-auto-tare-enabled', false);

  return (
    <div className="space-y-6">
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <NumberZero size={24} className="text-primary" />
            Tara Automática
          </CardTitle>
          <CardDescription>
            Configure o comportamento de tara automática da balança
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border">
            <div className="space-y-1 flex-1">
              <Label htmlFor="auto-tare" className="text-base font-medium cursor-pointer">
                Tarar ao abrir diálogo de peso
              </Label>
              <p className="text-sm text-muted-foreground">
                Zera automaticamente a balança quando o diálogo de pesagem é aberto no PDV
              </p>
            </div>
            <Switch
              id="auto-tare"
              checked={autoTareEnabled}
              onCheckedChange={setAutoTareEnabled}
              className="ml-4"
            />
          </div>

          {autoTareEnabled && (
            <div className="flex items-start gap-3 p-4 bg-secondary/10 border border-secondary/20 rounded-lg">
              <CheckCircle size={20} className="text-secondary mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium">Tara automática ativada</p>
                <p className="text-sm text-muted-foreground">
                  A balança será automaticamente tarada quando você selecionar um produto por peso no PDV.
                  Isso garante que apenas o peso do produto seja medido, excluindo o peso do recipiente.
                </p>
              </div>
            </div>
          )}

          <Separator />

          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Como funciona</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Quando habilitado, a balança é zerada automaticamente ao abrir o diálogo de pesagem</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Você ainda pode tarar manualmente a qualquer momento usando o botão de tara no diálogo</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>A tara automática ocorre apenas uma vez por abertura do diálogo</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-0.5">•</span>
                <span>Requer que a balança esteja conectada via Bridge Local</span>
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scales size={24} className="text-muted-foreground" />
            Outras Configurações
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            Configurações adicionais de balança (porta serial, protocolo, estabilização) estarão disponíveis em breve
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

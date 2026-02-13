import { useState, useEffect } from 'react';
import { useKV } from '@github/spark/hooks';
import { Printer, Check, Warning, Info } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { thermalPrinter, type ThermalPrinterConfig } from '@/lib/thermal-printer';

export default function PrinterSettings() {
  const [config, setConfig] = useKV<ThermalPrinterConfig>('thermal-printer-config', {
    type: 'network',
    paperWidth: 80,
    ipAddress: 'localhost',
    port: 9100,
  });
  
  const [isTesting, setIsTesting] = useState(false);
  const [support, setSupport] = useState<{ supported: boolean; method?: string; error?: string } | null>(null);

  useEffect(() => {
    checkBrowserSupport();
  }, []);

  const checkBrowserSupport = async () => {
    const result = await thermalPrinter.checkSupport();
    setSupport(result);
  };

  const handleConfigChange = <K extends keyof ThermalPrinterConfig>(
    key: K,
    value: ThermalPrinterConfig[K]
  ) => {
    setConfig((current = { type: 'network', paperWidth: 80 }) => ({
      ...current,
      [key]: value,
    }) as ThermalPrinterConfig);
  };

  const handleSave = async () => {
    try {
      if (!config) {
        toast.error('Configuração inválida');
        return;
      }
      await thermalPrinter.saveConfig(config);
      toast.success('Configurações salvas com sucesso');
    } catch (error: any) {
      toast.error('Erro ao salvar configurações: ' + error.message);
    }
  };

  const handleTestPrint = async () => {
    setIsTesting(true);
    try {
      await thermalPrinter.testPrint();
      toast.success('Impressão de teste enviada com sucesso!');
    } catch (error: any) {
      toast.error('Erro ao imprimir: ' + error.message);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Configuração de Impressora Térmica</h3>
        <p className="text-sm text-muted-foreground">
          Configure a impressora térmica para etiquetas e comprovantes
        </p>
      </div>

      {support && !support.supported && (
        <Alert variant="destructive">
          <Warning size={20} />
          <AlertTitle>Suporte Limitado</AlertTitle>
          <AlertDescription>
            {support.error}
            <br />
            <br />
            <strong>Recomendação:</strong> Instale o Bridge Local (aplicativo auxiliar) para comunicação confiável
            com impressoras térmicas via USB/Serial ou use impressão de rede.
          </AlertDescription>
        </Alert>
      )}

      {support && support.supported && (
        <Alert>
          <Check size={20} className="text-secondary" />
          <AlertTitle>Suporte Detectado</AlertTitle>
          <AlertDescription>
            Seu navegador suporta comunicação direta com impressoras via {support.method}.
            Para melhor estabilidade, considere usar o Bridge Local ou impressão de rede.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Printer size={20} />
            Método de Conexão
          </CardTitle>
          <CardDescription>
            Selecione como deseja se conectar com a impressora térmica
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="printer-type">Tipo de Conexão</Label>
            <Select
              value={config?.type || 'network'}
              onValueChange={(value) => handleConfigChange('type', value as 'usb' | 'network' | 'serial')}
            >
              <SelectTrigger id="printer-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="network">Rede (IP/Bridge Local) - Recomendado</SelectItem>
                <SelectItem value="serial">Serial (Web Serial API)</SelectItem>
                <SelectItem value="usb">USB (WebUSB)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {config?.type === 'network' && 'Conecta via IP (impressora de rede ou Bridge Local rodando no PC)'}
              {config?.type === 'serial' && 'Conecta diretamente via porta serial (requer permissão do navegador)'}
              {config?.type === 'usb' && 'Conecta diretamente via USB (suporte limitado)'}
            </p>
          </div>

          {config?.type === 'network' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="ip-address">Endereço IP</Label>
                <Input
                  id="ip-address"
                  placeholder="192.168.1.100 ou localhost"
                  value={config?.ipAddress || ''}
                  onChange={(e) => handleConfigChange('ipAddress', e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Use "localhost" se estiver rodando o Bridge Local na mesma máquina
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="port">Porta</Label>
                <Input
                  id="port"
                  type="number"
                  placeholder="9100"
                  value={config?.port || ''}
                  onChange={(e) => handleConfigChange('port', parseInt(e.target.value))}
                />
                <p className="text-xs text-muted-foreground">
                  Porta padrão: 9100 (impressoras de rede) ou conforme configurado no Bridge Local
                </p>
              </div>
            </>
          )}

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="paper-width">Largura do Papel</Label>
            <Select
              value={config?.paperWidth?.toString() || '80'}
              onValueChange={(value) => handleConfigChange('paperWidth', parseInt(value) as 58 | 80)}
            >
              <SelectTrigger id="paper-width">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="58">58mm</SelectItem>
                <SelectItem value="80">80mm (Padrão)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex gap-3">
            <Button onClick={handleSave} className="flex-1">
              <Check className="mr-2" size={18} />
              Salvar Configurações
            </Button>
            <Button
              variant="outline"
              onClick={handleTestPrint}
              disabled={isTesting}
              className="flex-1"
            >
              <Printer className="mr-2" size={18} />
              {isTesting ? 'Imprimindo...' : 'Teste de Impressão'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Alert>
        <Info size={20} />
        <AlertTitle>Sobre o Bridge Local</AlertTitle>
        <AlertDescription>
          <div className="space-y-2 text-sm">
            <p>
              O <strong>Bridge Local</strong> é um aplicativo leve que roda em segundo plano no computador do caixa
              e permite comunicação confiável entre o navegador e impressoras térmicas USB/Serial.
            </p>
            <p className="font-medium">Funcionalidades:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Leitura de balança via Serial/USB</li>
              <li>Impressão térmica (ESC/POS) sem limitações do navegador</li>
              <li>Conexão automática com dispositivos</li>
              <li>Configuração simples via interface web</li>
            </ul>
            <p className="text-muted-foreground text-xs mt-3">
              Sem o Bridge Local, você pode usar impressão do navegador (window.print) ou conectar impressoras
              de rede via IP.
            </p>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}

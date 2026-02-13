import { useState, useEffect } from 'react';
import { useKV } from '@github/spark/hooks';
import { useBridgeService } from '@/hooks/use-bridge-service';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { 
  Printer, 
  Scales, 
  CheckCircle, 
  XCircle, 
  Play,
  Stop,
  Plugs,
  TestTube,
  Info,
  Download,
  Gear,
  MagnifyingGlass,
  Warning
} from '@phosphor-icons/react';
import { PrinterConfig, ScaleConfig, BridgeStatus, DiscoveredDevice } from '@/types/bridge';
import DeviceDiscovery from './settings/DeviceDiscovery';
import LiveWeightDisplay from './bridge/LiveWeightDisplay';

const DEFAULT_PRINTER_CONFIG: PrinterConfig = {
  connectionType: 'network',
  networkIp: 'localhost',
  networkPort: '9100',
  serialPort: 'COM1',
  baudRate: '9600',
  paperWidth: '80',
  enabled: true
};

const DEFAULT_SCALE_CONFIG: ScaleConfig = {
  connectionType: 'serial',
  serialPort: 'COM2',
  baudRate: '9600',
  protocol: 'toledo',
  stableWeight: true,
  autoTare: false,
  enabled: true
};

export default function BridgeLocal() {
  const [printerConfig, setPrinterConfig] = useKV<PrinterConfig>('bridge-printer-config', DEFAULT_PRINTER_CONFIG);
  const [scaleConfig, setScaleConfig] = useKV<ScaleConfig>('bridge-scale-config', DEFAULT_SCALE_CONFIG);

  const {
    status: bridgeStatus,
    lastWeightReading,
    configurePrinter,
    configureScale,
    testPrinter,
    readWeight,
    isConnected,
    isPrinterConnected,
    isScaleConnected
  } = useBridgeService();

  const [testing, setTesting] = useState<'printer' | 'scale' | null>(null);
  const [showDiscovery, setShowDiscovery] = useState(false);

  const currentPrinterConfig = printerConfig || DEFAULT_PRINTER_CONFIG;
  const currentScaleConfig = scaleConfig || DEFAULT_SCALE_CONFIG;

  useEffect(() => {
    if (lastWeightReading && testing === 'scale') {
      toast.success('Leitura concluída', {
        description: `Peso: ${lastWeightReading.weight.toFixed(3)} ${lastWeightReading.unit}${lastWeightReading.stable ? ' (estável)' : ''}`
      });
      setTesting(null);
    }
  }, [lastWeightReading, testing]);

  const handleDeviceSelect = (device: DiscoveredDevice) => {
    if (device.type === 'printer') {
      const newConfig: PrinterConfig = {
        ...currentPrinterConfig,
        connectionType: device.connectionType,
        networkIp: device.address,
        networkPort: device.port || '9100',
        serialPort: device.address,
        enabled: true
      };
      setPrinterConfig(newConfig);
      toast.success('Impressora selecionada', {
        description: `${device.name} configurada com sucesso`
      });
    } else if (device.type === 'scale') {
      const newConfig: ScaleConfig = {
        ...currentScaleConfig,
        connectionType: device.connectionType === 'network' ? 'serial' : device.connectionType,
        serialPort: device.address,
        protocol: (device.protocol as ScaleConfig['protocol']) || 'generic',
        enabled: true
      };
      setScaleConfig(newConfig);
      toast.success('Balança selecionada', {
        description: `${device.name} configurada com sucesso`
      });
    }
    setShowDiscovery(false);
  };

  const handleTestPrinter = async () => {
    if (!isConnected) {
      toast.error('Bridge não conectado', {
        description: 'O serviço Bridge Local não está rodando'
      });
      return;
    }

    setTesting('printer');
    toast.info('Enviando teste para impressora...');

    try {
      await testPrinter();
      setTesting(null);
      toast.success('Impressão de teste concluída', {
        description: 'Verifique se a etiqueta foi impressa corretamente'
      });
    } catch (error) {
      setTesting(null);
      toast.error('Falha no teste', {
        description: 'Erro ao imprimir. Verifique a configuração da impressora.'
      });
    }
  };

  const handleTestScale = async () => {
    if (!isConnected) {
      toast.error('Bridge não conectado', {
        description: 'O serviço Bridge Local não está rodando'
      });
      return;
    }

    setTesting('scale');
    toast.info('Lendo balança...');

    try {
      await readWeight();
    } catch (error) {
      setTesting(null);
      toast.error('Falha na leitura', {
        description: 'Erro ao ler balança. Verifique a configuração.'
      });
    }
  };

  const handleSavePrinterConfig = async () => {
    setPrinterConfig(currentPrinterConfig);
    
    if (isConnected && currentPrinterConfig.enabled) {
      try {
        await configurePrinter(currentPrinterConfig);
        toast.success('Configuração salva e aplicada', {
          description: 'Impressora configurada com sucesso'
        });
      } catch (error) {
        toast.error('Erro ao configurar impressora', {
          description: 'Configuração salva mas não foi possível conectar'
        });
      }
    } else {
      toast.success('Configuração salva', {
        description: 'Inicie o Bridge para aplicar as configurações'
      });
    }
  };

  const handleSaveScaleConfig = async () => {
    setScaleConfig(currentScaleConfig);
    
    if (isConnected && currentScaleConfig.enabled) {
      try {
        await configureScale(currentScaleConfig);
        toast.success('Configuração salva e aplicada', {
          description: 'Balança configurada com sucesso'
        });
      } catch (error) {
        toast.error('Erro ao configurar balança', {
          description: 'Configuração salva mas não foi possível conectar'
        });
      }
    } else {
      toast.success('Configuração salva', {
        description: 'Inicie o Bridge para aplicar as configurações'
      });
    }
  };

  const updatePrinterConfig = (updates: Partial<PrinterConfig>) => {
    setPrinterConfig((prev) => ({ ...currentPrinterConfig, ...updates }));
  };

  const updateScaleConfig = (updates: Partial<ScaleConfig>) => {
    setScaleConfig((prev) => ({ ...currentScaleConfig, ...updates }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Bridge Local</h1>
          <p className="text-muted-foreground mt-1">
            Gerenciador de dispositivos para impressoras e balanças
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Badge variant={isConnected ? 'default' : 'secondary'} className="text-sm px-3 py-1">
            {isConnected ? 'Conectado' : 'Desconectado'}
          </Badge>
        </div>
      </div>

      {!isConnected && (
        <Card className="p-4 bg-destructive/10 border-destructive/50">
          <div className="flex items-start gap-3">
            <Warning size={24} className="text-destructive flex-shrink-0 mt-0.5" weight="fill" />
            <div>
              <div className="font-semibold text-destructive mb-1">
                Bridge Local não detectado
              </div>
              <div className="text-sm text-destructive/80 leading-relaxed">
                O serviço Bridge Local não está rodando. Baixe e instale o aplicativo desktop
                no computador onde os dispositivos estão conectados.
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Status do Serviço</div>
              <div className="text-2xl font-bold font-mono">
                {isConnected ? 'ONLINE' : 'OFFLINE'}
              </div>
            </div>
            <div className={`p-3 rounded-lg ${isConnected ? 'bg-secondary' : 'bg-muted'}`}>
              <Plugs size={24} weight={isConnected ? 'fill' : 'regular'} />
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            Versão {bridgeStatus.bridgeVersion || '1.0.0'}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Impressora</div>
              <div className="text-2xl font-bold font-mono">
                {isPrinterConnected ? (
                  <span className="text-secondary flex items-center gap-2">
                    <CheckCircle weight="fill" size={20} />
                    Conectada
                  </span>
                ) : (
                  <span className="text-muted-foreground flex items-center gap-2">
                    <XCircle weight="fill" size={20} />
                    Desconectada
                  </span>
                )}
              </div>
            </div>
            <div className={`p-3 rounded-lg ${isPrinterConnected ? 'bg-secondary/20' : 'bg-muted'}`}>
              <Printer size={24} weight={isPrinterConnected ? 'fill' : 'regular'} />
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            {currentPrinterConfig.connectionType === 'network' 
              ? `${currentPrinterConfig.networkIp}:${currentPrinterConfig.networkPort}`
              : currentPrinterConfig.serialPort}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Balança</div>
              <div className="text-2xl font-bold font-mono">
                {isScaleConnected ? (
                  <span className="text-secondary flex items-center gap-2">
                    <CheckCircle weight="fill" size={20} />
                    Conectada
                  </span>
                ) : (
                  <span className="text-muted-foreground flex items-center gap-2">
                    <XCircle weight="fill" size={20} />
                    Desconectada
                  </span>
                )}
              </div>
            </div>
            <div className={`p-3 rounded-lg ${isScaleConnected ? 'bg-secondary/20' : 'bg-muted'}`}>
              <Scales size={24} weight={isScaleConnected ? 'fill' : 'regular'} />
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            {currentScaleConfig.protocol.toUpperCase()} @ {currentScaleConfig.serialPort}
          </div>
        </Card>
      </div>

      {isScaleConnected && (
        <LiveWeightDisplay reading={lastWeightReading} isConnected={isConnected} />
      )}

      <Card className="bg-accent/10 border-accent/50">
        <div className="p-4 flex items-start gap-3">
          <Info size={24} className="text-accent flex-shrink-0 mt-0.5" weight="fill" />
          <div>
            <div className="font-semibold text-accent-foreground mb-1">
              Sobre o Bridge Local
            </div>
            <div className="text-sm text-accent-foreground/80 leading-relaxed">
              O Bridge Local é um serviço que roda no computador do caixa para gerenciar a comunicação com dispositivos
              de hardware (impressoras térmicas e balanças). Ele permite que o sistema PDV se comunique diretamente
              com os dispositivos via porta serial, USB ou rede, sem as limitações do navegador.
            </div>
          </div>
        </div>
      </Card>

      {showDiscovery && (
        <DeviceDiscovery onDeviceSelect={handleDeviceSelect} />
      )}

      {!showDiscovery && (
        <Card className="p-4 bg-accent/10 border-accent/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MagnifyingGlass size={24} weight="bold" className="text-accent" />
              <div>
                <div className="font-semibold text-sm">Descoberta Automática de Dispositivos</div>
                <div className="text-xs text-muted-foreground">
                  Detecte automaticamente impressoras e balanças conectadas
                </div>
              </div>
            </div>
            <Button variant="default" onClick={() => setShowDiscovery(true)}>
              <MagnifyingGlass className="mr-2" size={16} weight="bold" />
              Descobrir Dispositivos
            </Button>
          </div>
        </Card>
      )}

      <Tabs defaultValue="printer" className="space-y-4">
        <TabsList className="grid grid-cols-2 w-full max-w-md">
          <TabsTrigger value="printer">
            <Printer className="mr-2" size={18} />
            Impressora
          </TabsTrigger>
          <TabsTrigger value="scale">
            <Scales className="mr-2" size={18} />
            Balança
          </TabsTrigger>
        </TabsList>

        <TabsContent value="printer" className="space-y-4">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Configuração da Impressora</h2>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTestPrinter}
                  disabled={testing !== null}
                >
                  <TestTube className="mr-2" size={16} />
                  {testing === 'printer' ? 'Testando...' : 'Testar'}
                </Button>
                <Button size="sm" onClick={handleSavePrinterConfig}>
                  <Gear className="mr-2" size={16} weight="fill" />
                  Salvar
                </Button>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="printer-type">Tipo de Conexão</Label>
                <Select
                  value={currentPrinterConfig.connectionType}
                  onValueChange={(value) =>
                    updatePrinterConfig({ connectionType: value as PrinterConfig['connectionType'] })
                  }
                >
                  <SelectTrigger id="printer-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="network">Rede (TCP/IP)</SelectItem>
                    <SelectItem value="serial">Serial (COM)</SelectItem>
                    <SelectItem value="usb">USB</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Recomendado: Rede (mais estável e rápido)
                </p>
              </div>

              {currentPrinterConfig.connectionType === 'network' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="printer-ip">Endereço IP</Label>
                      <Input
                        id="printer-ip"
                        value={currentPrinterConfig.networkIp}
                        onChange={(e) => updatePrinterConfig({ networkIp: e.target.value })}
                        placeholder="192.168.1.100"
                        className="font-mono"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="printer-port">Porta</Label>
                      <Input
                        id="printer-port"
                        value={currentPrinterConfig.networkPort}
                        onChange={(e) => updatePrinterConfig({ networkPort: e.target.value })}
                        placeholder="9100"
                        className="font-mono"
                      />
                    </div>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-sm font-semibold mb-1">Como configurar impressora de rede:</div>
                    <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                      <li>Conecte a impressora térmica ao roteador via cabo de rede</li>
                      <li>Acesse o menu da impressora e anote o endereço IP</li>
                      <li>Digite o IP acima (ex: 192.168.1.100)</li>
                      <li>Mantenha a porta padrão 9100 (RAW printing)</li>
                    </ol>
                  </div>
                </>
              )}

              {(currentPrinterConfig.connectionType === 'serial' || currentPrinterConfig.connectionType === 'usb') && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="printer-serial">Porta {currentPrinterConfig.connectionType === 'serial' ? 'Serial' : 'USB'}</Label>
                      <Select
                        value={currentPrinterConfig.serialPort}
                        onValueChange={(value) => updatePrinterConfig({ serialPort: value })}
                      >
                        <SelectTrigger id="printer-serial">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="COM1">COM1</SelectItem>
                          <SelectItem value="COM2">COM2</SelectItem>
                          <SelectItem value="COM3">COM3</SelectItem>
                          <SelectItem value="COM4">COM4</SelectItem>
                          <SelectItem value="/dev/ttyUSB0">/dev/ttyUSB0 (Linux)</SelectItem>
                          <SelectItem value="/dev/ttyUSB1">/dev/ttyUSB1 (Linux)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="printer-baud">Baud Rate</Label>
                      <Select
                        value={currentPrinterConfig.baudRate}
                        onValueChange={(value) => updatePrinterConfig({ baudRate: value })}
                      >
                        <SelectTrigger id="printer-baud">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="9600">9600</SelectItem>
                          <SelectItem value="19200">19200</SelectItem>
                          <SelectItem value="38400">38400</SelectItem>
                          <SelectItem value="115200">115200</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="paper-width">Largura do Papel</Label>
                <Select
                  value={currentPrinterConfig.paperWidth}
                  onValueChange={(value) => updatePrinterConfig({ paperWidth: value as '58' | '80' })}
                >
                  <SelectTrigger id="paper-width">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="58">58mm (pequeno)</SelectItem>
                    <SelectItem value="80">80mm (padrão)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="printer-enabled"
                  checked={currentPrinterConfig.enabled}
                  onChange={(e) => updatePrinterConfig({ enabled: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="printer-enabled" className="cursor-pointer">
                  Habilitar impressora
                </Label>
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="scale" className="space-y-4">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Configuração da Balança</h2>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTestScale}
                  disabled={testing !== null}
                >
                  <TestTube className="mr-2" size={16} />
                  {testing === 'scale' ? 'Lendo...' : 'Testar'}
                </Button>
                <Button size="sm" onClick={handleSaveScaleConfig}>
                  <Gear className="mr-2" size={16} weight="fill" />
                  Salvar
                </Button>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="scale-protocol">Protocolo da Balança</Label>
                <Select
                  value={currentScaleConfig.protocol}
                  onValueChange={(value) =>
                    updateScaleConfig({ protocol: value as ScaleConfig['protocol'] })
                  }
                >
                  <SelectTrigger id="scale-protocol">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="toledo">Toledo</SelectItem>
                    <SelectItem value="filizola">Filizola</SelectItem>
                    <SelectItem value="urano">Urano</SelectItem>
                    <SelectItem value="generic">Genérico</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Selecione o fabricante/modelo da sua balança
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="scale-type">Tipo de Conexão</Label>
                <Select
                  value={currentScaleConfig.connectionType}
                  onValueChange={(value) =>
                    updateScaleConfig({ connectionType: value as ScaleConfig['connectionType'] })
                  }
                >
                  <SelectTrigger id="scale-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="serial">Serial (COM)</SelectItem>
                    <SelectItem value="usb">USB</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="scale-serial">Porta {currentScaleConfig.connectionType === 'serial' ? 'Serial' : 'USB'}</Label>
                  <Select
                    value={currentScaleConfig.serialPort}
                    onValueChange={(value) => updateScaleConfig({ serialPort: value })}
                  >
                    <SelectTrigger id="scale-serial">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COM1">COM1</SelectItem>
                      <SelectItem value="COM2">COM2</SelectItem>
                      <SelectItem value="COM3">COM3</SelectItem>
                      <SelectItem value="COM4">COM4</SelectItem>
                      <SelectItem value="/dev/ttyUSB0">/dev/ttyUSB0 (Linux)</SelectItem>
                      <SelectItem value="/dev/ttyUSB1">/dev/ttyUSB1 (Linux)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="scale-baud">Baud Rate</Label>
                  <Select
                    value={currentScaleConfig.baudRate}
                    onValueChange={(value) => updateScaleConfig({ baudRate: value })}
                  >
                    <SelectTrigger id="scale-baud">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="4800">4800</SelectItem>
                      <SelectItem value="9600">9600</SelectItem>
                      <SelectItem value="19200">19200</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="stable-weight"
                    checked={currentScaleConfig.stableWeight}
                    onChange={(e) => updateScaleConfig({ stableWeight: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="stable-weight" className="cursor-pointer">
                    Aguardar peso estável
                  </Label>
                </div>
                <p className="text-xs text-muted-foreground ml-6">
                  Recomendado: o sistema só aceita a leitura quando o peso estabilizar
                </p>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="auto-tare"
                    checked={currentScaleConfig.autoTare}
                    onChange={(e) => updateScaleConfig({ autoTare: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="auto-tare" className="cursor-pointer">
                    Tara automática
                  </Label>
                </div>
                <p className="text-xs text-muted-foreground ml-6">
                  Zera a balança automaticamente antes de cada leitura
                </p>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="scale-enabled"
                    checked={currentScaleConfig.enabled}
                    onChange={(e) => updateScaleConfig({ enabled: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="scale-enabled" className="cursor-pointer">
                    Habilitar balança
                  </Label>
                </div>
              </div>

              <div className="p-3 bg-muted rounded-lg">
                <div className="text-sm font-semibold mb-1">Configuração típica por fabricante:</div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <div><strong>Toledo:</strong> 9600 baud, protocolo contínuo</div>
                  <div><strong>Filizola:</strong> 4800 baud, protocolo sob demanda</div>
                  <div><strong>Urano:</strong> 9600 baud, protocolo misto</div>
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="p-6 bg-muted/50">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-primary rounded-lg">
            <Download size={24} className="text-primary-foreground" weight="fill" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg mb-2">Baixar Bridge Local Desktop</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Para usar o Bridge Local, você precisa baixar e instalar o aplicativo desktop no computador
              onde a impressora e balança estão conectadas. O aplicativo roda em segundo plano e gerencia
              a comunicação com os dispositivos.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" size="sm">
                <Download className="mr-2" size={16} />
                Windows (64-bit)
              </Button>
              <Button variant="outline" size="sm">
                <Download className="mr-2" size={16} />
                Linux (64-bit)
              </Button>
              <Button variant="outline" size="sm">
                <Download className="mr-2" size={16} />
                macOS (Universal)
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

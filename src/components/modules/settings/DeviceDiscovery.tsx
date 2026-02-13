import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDeviceDiscovery } from '@/hooks/use-device-discovery';
import { DiscoveredDevice } from '@/types/bridge';
import {
  MagnifyingGlass,
  Printer,
  Scales,
  CheckCircle,
  XCircle,
  Question,
  WifiHigh,
  Usb,
  PlugsConnected,
  ArrowRight
} from '@phosphor-icons/react';

interface DeviceDiscoveryProps {
  onDeviceSelect: (device: DiscoveredDevice) => void;
}

export default function DeviceDiscovery({ onDeviceSelect }: DeviceDiscoveryProps) {
  const {
    discovering,
    progress,
    discoveredDevices,
    startDiscovery,
    stopDiscovery,
    clearDevices
  } = useDeviceDiscovery();

  const getDeviceIcon = (device: DiscoveredDevice) => {
    if (device.type === 'printer') {
      return <Printer size={24} weight="fill" className="text-primary" />;
    }
    return <Scales size={24} weight="fill" className="text-secondary" />;
  };

  const getConnectionIcon = (connectionType: string) => {
    switch (connectionType) {
      case 'network':
        return <WifiHigh size={16} weight="fill" />;
      case 'usb':
        return <Usb size={16} weight="fill" />;
      case 'serial':
        return <PlugsConnected size={16} weight="fill" />;
      default:
        return <Question size={16} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'text-secondary';
      case 'offline':
        return 'text-destructive';
      default:
        return 'text-muted-foreground';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <CheckCircle weight="fill" className="text-secondary" />;
      case 'offline':
        return <XCircle weight="fill" className="text-destructive" />;
      default:
        return <Question weight="fill" className="text-muted-foreground" />;
    }
  };

  const printerDevices = discoveredDevices.filter(d => d.type === 'printer');
  const scaleDevices = discoveredDevices.filter(d => d.type === 'scale');

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <MagnifyingGlass size={24} weight="bold" />
              Descoberta Automática
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Detecte automaticamente impressoras e balanças conectadas
            </p>
          </div>
          <div className="flex gap-2">
            {discoveredDevices.length > 0 && !discovering && (
              <Button variant="outline" size="sm" onClick={clearDevices}>
                Limpar
              </Button>
            )}
            {discovering ? (
              <Button variant="destructive" size="sm" onClick={stopDiscovery}>
                <XCircle className="mr-2" size={16} weight="fill" />
                Parar
              </Button>
            ) : (
              <Button size="sm" onClick={startDiscovery}>
                <MagnifyingGlass className="mr-2" size={16} weight="bold" />
                Iniciar Descoberta
              </Button>
            )}
          </div>
        </div>

        {(discovering || progress.status !== 'idle') && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{progress.message}</span>
              <span className="font-mono font-semibold">{Math.round(progress.progress)}%</span>
            </div>
            <Progress value={progress.progress} className="h-2" />
            {progress.devicesFound > 0 && (
              <div className="text-sm text-secondary flex items-center gap-2">
                <CheckCircle size={16} weight="fill" />
                {progress.devicesFound} dispositivo(s) encontrado(s)
              </div>
            )}
          </div>
        )}

        {discoveredDevices.length > 0 && (
          <>
            <Separator />
            
            <div className="space-y-4">
              {printerDevices.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Printer size={18} weight="fill" />
                    Impressoras ({printerDevices.length})
                  </div>
                  <ScrollArea className="max-h-[300px]">
                    <div className="space-y-2 pr-4">
                      {printerDevices.map((device) => (
                        <Card
                          key={device.id}
                          className="p-4 hover:bg-accent/50 transition-colors cursor-pointer border-2 hover:border-primary"
                          onClick={() => onDeviceSelect(device)}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1">
                              <div className="p-2 bg-primary/10 rounded-lg mt-1">
                                {getDeviceIcon(device)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-sm flex items-center gap-2">
                                  {device.name}
                                  <Badge variant="outline" className="text-xs">
                                    {getConnectionIcon(device.connectionType)}
                                    <span className="ml-1 uppercase">{device.connectionType}</span>
                                  </Badge>
                                </div>
                                <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                                  <div className="font-mono">
                                    {device.address}
                                    {device.port && `:${device.port}`}
                                  </div>
                                  {device.manufacturer && (
                                    <div>Fabricante: {device.manufacturer}</div>
                                  )}
                                  {device.model && (
                                    <div>Modelo: {device.model}</div>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <div className={`flex items-center gap-1 text-xs ${getStatusColor(device.status)}`}>
                                {getStatusIcon(device.status)}
                                <span className="capitalize">{device.status}</span>
                              </div>
                              <Button size="sm" variant="ghost" className="h-8">
                                <ArrowRight size={16} weight="bold" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              {scaleDevices.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Scales size={18} weight="fill" />
                    Balanças ({scaleDevices.length})
                  </div>
                  <ScrollArea className="max-h-[300px]">
                    <div className="space-y-2 pr-4">
                      {scaleDevices.map((device) => (
                        <Card
                          key={device.id}
                          className="p-4 hover:bg-accent/50 transition-colors cursor-pointer border-2 hover:border-secondary"
                          onClick={() => onDeviceSelect(device)}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1">
                              <div className="p-2 bg-secondary/10 rounded-lg mt-1">
                                {getDeviceIcon(device)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-sm flex items-center gap-2">
                                  {device.name}
                                  <Badge variant="outline" className="text-xs">
                                    {getConnectionIcon(device.connectionType)}
                                    <span className="ml-1 uppercase">{device.connectionType}</span>
                                  </Badge>
                                </div>
                                <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                                  <div className="font-mono">{device.address}</div>
                                  {device.protocol && (
                                    <div>Protocolo: {device.protocol.toUpperCase()}</div>
                                  )}
                                  {device.manufacturer && (
                                    <div>Fabricante: {device.manufacturer}</div>
                                  )}
                                  {device.model && (
                                    <div>Modelo: {device.model}</div>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <div className={`flex items-center gap-1 text-xs ${getStatusColor(device.status)}`}>
                                {getStatusIcon(device.status)}
                                <span className="capitalize">{device.status}</span>
                              </div>
                              <Button size="sm" variant="ghost" className="h-8">
                                <ArrowRight size={16} weight="bold" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </div>
          </>
        )}

        {!discovering && discoveredDevices.length === 0 && progress.status === 'idle' && (
          <div className="py-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <MagnifyingGlass size={32} weight="thin" className="text-muted-foreground" />
            </div>
            <h4 className="font-semibold mb-2">Nenhum dispositivo encontrado</h4>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Clique em "Iniciar Descoberta" para escanear a rede local e portas seriais em busca de
              impressoras e balanças conectadas.
            </p>
          </div>
        )}

        {!discovering && discoveredDevices.length === 0 && progress.status === 'complete' && (
          <div className="py-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <Question size={32} weight="bold" className="text-muted-foreground" />
            </div>
            <h4 className="font-semibold mb-2">Nenhum dispositivo detectado</h4>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-4">
              Certifique-se de que os dispositivos estão ligados, conectados corretamente e na mesma rede.
            </p>
            <Button variant="outline" onClick={startDiscovery}>
              Tentar Novamente
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

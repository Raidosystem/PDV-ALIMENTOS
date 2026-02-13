import { useState, useEffect, useCallback } from 'react';
import { bridgeService, BridgeConnectionStatus, PrintRequest, WeightReading } from '@/lib/bridge-service';
import { PrinterConfig, ScaleConfig } from '@/types/bridge';

export function useBridgeService() {
  const [status, setStatus] = useState<BridgeConnectionStatus>(
    bridgeService.getConnectionStatus()
  );
  const [lastWeightReading, setLastWeightReading] = useState<WeightReading | null>(null);

  useEffect(() => {
    const unsubscribeStatus = bridgeService.onStatusChange((newStatus) => {
      setStatus(newStatus);
    });

    const unsubscribeWeight = bridgeService.onWeightReading((reading) => {
      setLastWeightReading(reading);
    });

    bridgeService.initialize().catch(console.error);

    return () => {
      unsubscribeStatus();
      unsubscribeWeight();
    };
  }, []);

  const configurePrinter = useCallback(async (config: PrinterConfig) => {
    await bridgeService.configurePrinter(config);
  }, []);

  const configureScale = useCallback(async (config: ScaleConfig) => {
    await bridgeService.configureScale(config);
  }, []);

  const print = useCallback(async (request: PrintRequest) => {
    await bridgeService.print(request);
  }, []);

  const readWeight = useCallback(async (): Promise<WeightReading> => {
    return await bridgeService.readWeight();
  }, []);

  const tareScale = useCallback(async () => {
    await bridgeService.tareScale();
  }, []);

  const testPrinter = useCallback(async () => {
    await bridgeService.testPrinter();
  }, []);

  return {
    status,
    lastWeightReading,
    configurePrinter,
    configureScale,
    print,
    readWeight,
    tareScale,
    testPrinter,
    isConnected: status.connected,
    isPrinterConnected: status.printerStatus === 'connected',
    isScaleConnected: status.scaleStatus === 'connected'
  };
}

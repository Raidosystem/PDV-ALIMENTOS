import { useState, useRef, useEffect } from 'react';
import { useKV } from '@github/spark/hooks';
import { Scales, Printer, X, ArrowsClockwise, CheckCircle, PlugsConnected, NumberZero, Lightning, Tag } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import type { Product, LabelTemplate } from '@/types';
import { thermalPrinter, type WeightLabel } from '@/lib/thermal-printer';
import { useBridgeService } from '@/hooks/use-bridge-service';

interface WeightLabelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onConfirm: (weight: number) => void;
}

export default function WeightLabelDialog({
  open,
  onOpenChange,
  product,
  onConfirm,
}: WeightLabelDialogProps) {
  const [weight, setWeight] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [isTaring, setIsTaring] = useState(false);
  const [autoTareEnabled, setAutoTareEnabled] = useKV<boolean>('scale-auto-tare-enabled', false);
  const [autoPrintEnabled, setAutoPrintEnabled] = useKV<boolean>('scale-auto-print-enabled', false);
  const [hasAutoTared, setHasAutoTared] = useState(false);
  const [lastPrintedWeight, setLastPrintedWeight] = useState<number | null>(null);
  const [labelTemplates] = useKV<LabelTemplate[]>('label-templates', []);
  const [selectedTemplateId, setSelectedTemplateId] = useKV<string | null>('selected-label-template', null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const { status, lastWeightReading, readWeight, isScaleConnected, tareScale } = useBridgeService();

  useEffect(() => {
    if (isLiveMode && lastWeightReading && open) {
      if (lastWeightReading.stable) {
        setWeight(lastWeightReading.weight.toFixed(3));
        
        if (autoPrintEnabled && product) {
          const currentWeight = lastWeightReading.weight;
          const MIN_WEIGHT = 0.01;
          const WEIGHT_TOLERANCE = 0.005;
          
          const shouldPrint = currentWeight >= MIN_WEIGHT &&
            (lastPrintedWeight === null || 
             Math.abs(currentWeight - lastPrintedWeight) > WEIGHT_TOLERANCE);
          
          if (shouldPrint) {
            handleAutoPrint(currentWeight);
          }
        }
      }
    }
  }, [lastWeightReading, isLiveMode, open, autoPrintEnabled, product, lastPrintedWeight]);

  useEffect(() => {
    if (!open) {
      setIsLiveMode(false);
      setWeight('');
      setHasAutoTared(false);
      setLastPrintedWeight(null);
    } else if (open && autoTareEnabled && isScaleConnected && !hasAutoTared) {
      handleAutoTare();
    }
  }, [open]);

  const handleAutoTare = async () => {
    setIsTaring(true);
    try {
      await tareScale();
      setHasAutoTared(true);
      toast.success('Balança tarada automaticamente');
    } catch (error: any) {
      toast.error('Erro ao tarar balança: ' + error.message);
    } finally {
      setIsTaring(false);
    }
  };

  const handleAutoPrint = async (weightValue: number) => {
    if (!product || isPrinting) return;

    setIsPrinting(true);
    try {
      const labelData: WeightLabel = {
        productName: product.name,
        weight: weightValue,
        pricePerKg: product.retailPrice,
        total: weightValue * product.retailPrice,
        unit: product.unit,
        sku: product.sku,
        barcode: product.barcode,
        location: product.location,
      };

      const selectedTemplate = getSelectedTemplate();
      await thermalPrinter.printWeightLabel(labelData, selectedTemplate);
      setLastPrintedWeight(weightValue);
      toast.success(`Etiqueta impressa: ${weightValue.toFixed(3)} ${product.unit}`);
    } catch (error: any) {
      toast.error('Erro ao imprimir: ' + error.message);
      console.error('Auto-print error:', error);
    } finally {
      setIsPrinting(false);
    }
  };

  const getSelectedTemplate = () => {
    if (!selectedTemplateId || !labelTemplates) return undefined;
    return labelTemplates.find(t => t.id === selectedTemplateId);
  };

  const handleReadScale = async () => {
    if (!isScaleConnected) {
      toast.error('Balança não conectada');
      return;
    }

    setIsReading(true);
    try {
      const reading = await readWeight();
      setWeight(reading.weight.toFixed(3));
      
      if (reading.stable) {
        toast.success('Peso lido da balança');
      } else {
        toast.warning('Peso instável - aguarde estabilização');
      }
    } catch (error: any) {
      toast.error('Erro ao ler balança: ' + error.message);
    } finally {
      setIsReading(false);
    }
  };

  const toggleLiveMode = () => {
    if (!isScaleConnected) {
      toast.error('Balança não conectada');
      return;
    }
    
    const newMode = !isLiveMode;
    setIsLiveMode(newMode);
    
    if (newMode) {
      toast.success('Modo de leitura contínua ativado');
    } else {
      toast.info('Modo de leitura contínua desativado');
    }
  };

  const handleTareScale = async () => {
    if (!isScaleConnected) {
      toast.error('Balança não conectada');
      return;
    }

    setIsTaring(true);
    try {
      await tareScale();
      toast.success('Balança tarada com sucesso');
    } catch (error: any) {
      toast.error('Erro ao tarar balança: ' + error.message);
    } finally {
      setIsTaring(false);
    }
  };

  const calculateTotal = () => {
    if (!product || !weight) return 0;
    return parseFloat(weight) * product.retailPrice;
  };

  const handlePrintLabel = async () => {
    if (!product || !weight) {
      toast.error('Peso não informado');
      return;
    }

    const weightNum = parseFloat(weight);
    if (weightNum <= 0) {
      toast.error('Peso inválido');
      return;
    }

    setIsPrinting(true);
    try {
      const labelData: WeightLabel = {
        productName: product.name,
        weight: weightNum,
        pricePerKg: product.retailPrice,
        total: calculateTotal(),
        unit: product.unit,
        sku: product.sku,
        barcode: product.barcode,
        location: product.location,
      };

      const selectedTemplate = getSelectedTemplate();
      await thermalPrinter.printWeightLabel(labelData, selectedTemplate);
      toast.success('Etiqueta impressa com sucesso!');
    } catch (error: any) {
      toast.error('Erro ao imprimir: ' + error.message);
      console.error('Print error:', error);
    } finally {
      setIsPrinting(false);
    }
  };

  const handleConfirm = () => {
    if (!weight) {
      toast.error('Peso não informado');
      return;
    }

    const weightNum = parseFloat(weight);
    if (weightNum <= 0) {
      toast.error('Peso inválido');
      return;
    }

    onConfirm(weightNum);
    setWeight('');
    onOpenChange(false);
  };

  const handleClose = () => {
    setWeight('');
    onOpenChange(false);
  };

  if (!product) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scales size={24} className="text-primary" />
            Venda por Peso
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            {isScaleConnected ? (
              <span className="flex items-center gap-1 text-secondary">
                <PlugsConnected size={14} />
                Balança conectada
              </span>
            ) : (
              <span className="text-muted-foreground">Balança desconectada</span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 bg-muted rounded-lg space-y-2">
            <div className="font-semibold text-lg">{product.name}</div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="secondary">{product.sku}</Badge>
              <span>•</span>
              <span>R$ {product.retailPrice.toFixed(2)} / {product.unit}</span>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            {isScaleConnected && (
              <>
                <div className="flex items-center justify-between p-3 bg-accent/20 rounded-lg border border-accent/40">
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-medium">Tarar automaticamente</span>
                    <span className="text-xs text-muted-foreground">Zera a balança ao abrir o diálogo</span>
                  </div>
                  <Switch
                    checked={autoTareEnabled}
                    onCheckedChange={setAutoTareEnabled}
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-primary/20 rounded-lg border border-primary/40">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <Lightning size={16} className="text-primary" weight="fill" />
                      <span className="text-sm font-medium">Imprimir automaticamente</span>
                    </div>
                    <span className="text-xs text-muted-foreground">Imprime etiqueta ao detectar peso estável</span>
                  </div>
                  <Switch
                    checked={autoPrintEnabled}
                    onCheckedChange={setAutoPrintEnabled}
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg border border-secondary/40">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${isLiveMode ? 'bg-secondary animate-pulse' : 'bg-muted-foreground/40'}`} />
                    <span className="text-sm font-medium">Leitura Contínua</span>
                    {lastWeightReading && isLiveMode && (
                      <Badge variant={lastWeightReading.stable ? "default" : "outline"} className="text-xs">
                        {lastWeightReading.stable ? (
                          <><CheckCircle size={12} className="mr-1" /> Estável</>
                        ) : (
                          'Instável'
                        )}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant={isLiveMode ? "default" : "outline"}
                    size="sm"
                    onClick={toggleLiveMode}
                    className="h-8"
                  >
                    {isLiveMode ? 'Desativar' : 'Ativar'}
                  </Button>
                </div>
              </>
            )}

            <div className="flex gap-2">
              <div className="flex-1 space-y-2">
                <Label htmlFor="weight">Peso ({product.unit})</Label>
                <Input
                  id="weight"
                  ref={inputRef}
                  type="number"
                  step="0.001"
                  placeholder="0.000"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="font-mono text-lg"
                  autoFocus
                  disabled={isLiveMode}
                />
              </div>
              <div className="flex items-end gap-2">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleTareScale}
                  disabled={isTaring || !isScaleConnected}
                  className="h-[42px]"
                  title={!isScaleConnected ? 'Balança não conectada' : 'Tarar/Zerar balança'}
                >
                  {isTaring ? (
                    <ArrowsClockwise className="animate-spin" size={20} />
                  ) : (
                    <NumberZero size={20} />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleReadScale}
                  disabled={isReading || !isScaleConnected || isLiveMode}
                  className="h-[42px]"
                  title={!isScaleConnected ? 'Balança não conectada' : 'Ler peso da balança'}
                >
                  {isReading ? (
                    <ArrowsClockwise className="animate-spin" size={20} />
                  ) : (
                    <Scales size={20} />
                  )}
                </Button>
              </div>
            </div>

            {weight && parseFloat(weight) > 0 && (
              <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Cálculo:</span>
                  <span className="text-sm text-muted-foreground font-mono">
                    {parseFloat(weight).toFixed(3)} × R$ {product.retailPrice.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold">Total:</span>
                  <span className="text-2xl font-bold text-primary">
                    R$ {calculateTotal().toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {labelTemplates && labelTemplates.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="label-template" className="flex items-center gap-2">
                  <Tag size={14} />
                  Modelo de Etiqueta
                </Label>
                <Select
                  value={selectedTemplateId || 'default'}
                  onValueChange={(value) => setSelectedTemplateId(value === 'default' ? null : value)}
                >
                  <SelectTrigger id="label-template">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Padrão do Sistema</SelectItem>
                    {labelTemplates.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name}
                        {template.productType && ` (${template.productType})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {autoPrintEnabled && isLiveMode && (
              <div className="flex items-center gap-2 p-3 bg-primary/10 rounded-lg border border-primary/30">
                <Lightning size={16} className="text-primary" weight="fill" />
                <span className="text-sm font-medium text-primary">
                  {isPrinting ? 'Imprimindo etiqueta...' : 'Aguardando peso estável para impressão'}
                </span>
                {isPrinting && (
                  <ArrowsClockwise className="animate-spin text-primary ml-auto" size={16} />
                )}
              </div>
            )}
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              onClick={handlePrintLabel}
              disabled={!weight || parseFloat(weight) <= 0 || isPrinting}
              className="flex items-center gap-2"
            >
              <Printer size={18} />
              {isPrinting ? 'Imprimindo...' : 'Imprimir Etiqueta'}
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={!weight || parseFloat(weight) <= 0}
              className="bg-primary hover:bg-primary/90"
            >
              Adicionar ao Carrinho
            </Button>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Pressione <kbd className="px-1.5 py-0.5 bg-muted rounded border text-[10px]">Enter</kbd> para
            adicionar ao carrinho
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

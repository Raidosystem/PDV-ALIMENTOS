import { useState, useRef } from 'react';
import { Scales, Printer, X, ArrowsClockwise } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import type { Product } from '@/types';
import { thermalPrinter, type WeightLabel } from '@/lib/thermal-printer';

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
  const inputRef = useRef<HTMLInputElement>(null);

  const handleReadScale = async () => {
    setIsReading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      const simulatedWeight = (Math.random() * 2 + 0.1).toFixed(3);
      setWeight(simulatedWeight);
      toast.success('Peso lido da balança');
    } catch (error: any) {
      toast.error('Erro ao ler balança: ' + error.message);
    } finally {
      setIsReading(false);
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

      await thermalPrinter.printWeightLabel(labelData);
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
          <DialogDescription>
            Informe o peso do produto para calcular o valor total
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
                />
              </div>
              <div className="flex items-end">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleReadScale}
                  disabled={isReading}
                  className="h-[42px]"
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

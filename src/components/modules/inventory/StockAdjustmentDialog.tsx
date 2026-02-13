import { useState } from 'react';
import { useKV } from '@github/spark/hooks';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import type { Product, StockMovement } from '@/types';

interface StockAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function StockAdjustmentDialog({ open, onOpenChange }: StockAdjustmentDialogProps) {
  const [products, setProducts] = useKV<Product[]>('products', []);
  const [movements, setMovements] = useKV<StockMovement[]>('stock-movements', []);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [adjustmentType, setAdjustmentType] = useState<'add' | 'subtract'>('add');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedProduct = products?.find((p) => p.id === selectedProductId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProductId || !quantity || !reason) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    const product = products?.find((p) => p.id === selectedProductId);
    if (!product) {
      toast.error('Produto não encontrado');
      return;
    }

    setIsSubmitting(true);

    try {
      const qty = parseFloat(quantity);
      if (isNaN(qty) || qty <= 0) {
        toast.error('Quantidade inválida');
        return;
      }

      const previousStock = product.stock;
      const adjustmentAmount = adjustmentType === 'add' ? qty : -qty;
      const newStock = previousStock + adjustmentAmount;

      if (newStock < 0) {
        toast.error('O estoque não pode ficar negativo');
        return;
      }

      const movement: StockMovement = {
        id: `mov-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        productId: selectedProductId,
        type: 'adjustment',
        quantity: qty,
        previousStock,
        newStock,
        reason: `Ajuste manual: ${reason}`,
        operatorId: 'system',
        createdAt: new Date(),
      };

      setMovements((current) => [...(current || []), movement]);
      setProducts((current) =>
        (current || []).map((p) =>
          p.id === selectedProductId
            ? { ...p, stock: newStock, updatedAt: new Date() }
            : p
        )
      );

      toast.success(
        `Estoque ajustado: ${adjustmentType === 'add' ? '+' : '-'}${qty} ${product.unit} de ${product.name}`
      );

      setSelectedProductId('');
      setAdjustmentType('add');
      setQuantity('');
      setReason('');
      onOpenChange(false);
    } catch (error) {
      toast.error('Erro ao ajustar estoque');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSelectedProductId('');
      setAdjustmentType('add');
      setQuantity('');
      setReason('');
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Ajustar Estoque</DialogTitle>
            <DialogDescription>
              Adicione ou remova itens do estoque com justificativa
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="product">Produto *</Label>
              <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                <SelectTrigger id="product">
                  <SelectValue placeholder="Selecione o produto" />
                </SelectTrigger>
                <SelectContent>
                  {products && products.length > 0 ? (
                    products
                      .filter((p) => p.active)
                      .map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name} ({product.sku}) - Estoque: {product.stock} {product.unit}
                        </SelectItem>
                      ))
                  ) : (
                    <SelectItem value="none" disabled>
                      Nenhum produto cadastrado
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="adjustmentType">Tipo de Ajuste *</Label>
                <Select
                  value={adjustmentType}
                  onValueChange={(value: 'add' | 'subtract') => setAdjustmentType(value)}
                >
                  <SelectTrigger id="adjustmentType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">Adicionar (+)</SelectItem>
                    <SelectItem value="subtract">Remover (-)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="quantity">
                  Quantidade * {selectedProduct && `(${selectedProduct.unit})`}
                </Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.001"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="0"
                  required
                  className="font-mono"
                />
              </div>
            </div>

            {selectedProduct && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Estoque atual: <span className="font-mono font-semibold text-foreground">{selectedProduct.stock} {selectedProduct.unit}</span>
                </p>
                {quantity && !isNaN(parseFloat(quantity)) && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Novo estoque: {' '}
                    <span className="font-mono font-semibold text-foreground">
                      {adjustmentType === 'add'
                        ? selectedProduct.stock + parseFloat(quantity)
                        : selectedProduct.stock - parseFloat(quantity)}{' '}
                      {selectedProduct.unit}
                    </span>
                  </p>
                )}
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="reason">Motivo do Ajuste *</Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ex: Contagem física, produto danificado, erro de lançamento..."
                required
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !selectedProductId || !quantity || !reason}
              className="bg-primary hover:bg-primary/90"
            >
              {isSubmitting ? 'Ajustando...' : 'Confirmar Ajuste'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

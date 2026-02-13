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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import type { Product, ProductBatch, StockMovement } from '@/types';
import { formatBatchNumber } from '@/lib/inventory';

interface BatchEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function BatchEntryDialog({ open, onOpenChange }: BatchEntryDialogProps) {
  const [products, setProducts] = useKV<Product[]>('products', []);
  const [batches, setBatches] = useKV<ProductBatch[]>('product-batches', []);
  const [movements, setMovements] = useKV<StockMovement[]>('stock-movements', []);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [batchNumber, setBatchNumber] = useState(formatBatchNumber());
  const [quantity, setQuantity] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedProduct = products?.find((p) => p.id === selectedProductId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedProductId || !quantity) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    const product = products?.find((p) => p.id === selectedProductId);
    if (!product) {
      toast.error('Produto não encontrado');
      return;
    }

    if (product.controlsExpiration && !expirationDate) {
      toast.error('Este produto requer data de validade');
      return;
    }

    setIsSubmitting(true);

    try {
      const qty = parseFloat(quantity);
      if (isNaN(qty) || qty <= 0) {
        toast.error('Quantidade inválida');
        return;
      }

      const newBatch: ProductBatch = {
        id: `batch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        productId: selectedProductId,
        batchNumber,
        quantity: qty,
        expirationDate: expirationDate ? new Date(expirationDate) : undefined,
        receivedDate: new Date(),
        location: location || undefined,
      };

      const previousStock = product.stock;
      const newStock = previousStock + qty;

      const movement: StockMovement = {
        id: `mov-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        productId: selectedProductId,
        batchId: newBatch.id,
        type: 'entry',
        quantity: qty,
        previousStock,
        newStock,
        reason: `Entrada de estoque - Lote ${batchNumber}`,
        operatorId: 'system',
        createdAt: new Date(),
      };

      setBatches((current) => [...(current || []), newBatch]);
      setMovements((current) => [...(current || []), movement]);
      setProducts((current) =>
        (current || []).map((p) =>
          p.id === selectedProductId
            ? { ...p, stock: newStock, updatedAt: new Date() }
            : p
        )
      );

      toast.success(`Entrada registrada: ${qty} ${product.unit} de ${product.name}`);
      
      setSelectedProductId('');
      setBatchNumber(formatBatchNumber());
      setQuantity('');
      setExpirationDate('');
      setLocation('');
      onOpenChange(false);
    } catch (error) {
      toast.error('Erro ao registrar entrada');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSelectedProductId('');
      setBatchNumber(formatBatchNumber());
      setQuantity('');
      setExpirationDate('');
      setLocation('');
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Registrar Entrada de Estoque</DialogTitle>
            <DialogDescription>
              Adicione um novo lote ao estoque com controle FEFO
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
                          {product.name} ({product.sku})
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
                <Label htmlFor="batchNumber">Número do Lote *</Label>
                <Input
                  id="batchNumber"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="L240115-001"
                  required
                />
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

            {selectedProduct?.controlsExpiration && (
              <div className="grid gap-2">
                <Label htmlFor="expirationDate">
                  Data de Validade * {selectedProduct.controlsExpiration && '(obrigatório)'}
                </Label>
                <Input
                  id="expirationDate"
                  type="date"
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  required={selectedProduct?.controlsExpiration}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            )}

            {!selectedProduct?.controlsExpiration && selectedProduct && (
              <div className="grid gap-2">
                <Label htmlFor="expirationDate">Data de Validade (opcional)</Label>
                <Input
                  id="expirationDate"
                  type="date"
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="location">Localização (opcional)</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex: Freezer 1, Vitrine, Depósito A"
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
              disabled={isSubmitting || !selectedProductId || !quantity}
              className="bg-primary hover:bg-primary/90"
            >
              {isSubmitting ? 'Registrando...' : 'Registrar Entrada'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

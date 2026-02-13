import { useState, useMemo, useRef } from 'react';
import { useKV } from '@github/spark/hooks';
import { 
  Printer, 
  MagnifyingGlass, 
  QrCode,
  CheckSquare,
  Square,
  Lightning
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import type { Product, ProductBatch } from '@/types';
import { formatDate, getExpirationStatus } from '@/lib/inventory';
import PrintableBatchLabels from './PrintableBatchLabels';
import { thermalPrinter, type BatchLabel } from '@/lib/thermal-printer';

interface BatchLabelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function BatchLabelDialog({ open, onOpenChange }: BatchLabelDialogProps) {
  const [products] = useKV<Product[]>('products', []);
  const [batches] = useKV<ProductBatch[]>('product-batches', []);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBatches, setSelectedBatches] = useState<Set<string>>(new Set());
  const [isPrinting, setIsPrinting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const filteredBatches = useMemo(() => {
    let filtered = batches || [];

    if (searchQuery) {
      filtered = filtered.filter((batch) => {
        const product = products?.find((p) => p.id === batch.productId);
        return (
          batch.batchNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product?.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
      });
    }

    return filtered.sort((a, b) => {
      return new Date(b.receivedDate).getTime() - new Date(a.receivedDate).getTime();
    });
  }, [batches, products, searchQuery]);

  const getProductData = (productId: string) => {
    return products?.find((p) => p.id === productId);
  };

  const toggleBatch = (batchId: string) => {
    const newSelected = new Set(selectedBatches);
    if (newSelected.has(batchId)) {
      newSelected.delete(batchId);
    } else {
      newSelected.add(batchId);
    }
    setSelectedBatches(newSelected);
  };

  const toggleAll = () => {
    if (selectedBatches.size === filteredBatches.length) {
      setSelectedBatches(new Set());
    } else {
      setSelectedBatches(new Set(filteredBatches.map(b => b.id)));
    }
  };

  const handlePrint = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 500);
  };

  const handleThermalPrint = async () => {
    if (selectedBatches.size === 0) {
      toast.error('Selecione ao menos um lote');
      return;
    }

    setIsPrinting(true);
    try {
      const batchesToPrint = selectedBatchesData;
      
      for (const batch of batchesToPrint) {
        const product = products?.find((p) => p.id === batch.productId);
        
        if (!product) continue;

        const qrData = JSON.stringify({
          batch: batch.batchNumber,
          product: product.name,
          sku: product.sku,
          exp: batch.expirationDate ? formatDate(batch.expirationDate) : null,
          qty: batch.quantity,
          unit: product.unit,
          received: formatDate(batch.receivedDate),
        });

        const labelData: BatchLabel = {
          batchNumber: batch.batchNumber,
          productName: product.name,
          sku: product.sku,
          quantity: batch.quantity,
          unit: product.unit,
          receivedDate: batch.receivedDate,
          expirationDate: batch.expirationDate,
          location: batch.location,
          qrData,
        };

        await thermalPrinter.printBatchLabel(labelData);
        
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      toast.success(`${batchesToPrint.length} etiquetas enviadas para impressão térmica!`);
    } catch (error: any) {
      toast.error('Erro ao imprimir: ' + error.message);
      console.error('Thermal print error:', error);
    } finally {
      setIsPrinting(false);
    }
  };

  const selectedBatchesData = useMemo(() => {
    return filteredBatches.filter(b => selectedBatches.has(b.id));
  }, [filteredBatches, selectedBatches]);

  const handleClose = () => {
    setSelectedBatches(new Set());
    setSearchQuery('');
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode size={24} className="text-primary" />
              Imprimir Etiquetas de Lote
            </DialogTitle>
            <DialogDescription>
              Selecione os lotes para impressão de etiquetas com QR code e data de validade
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 flex flex-col gap-4 overflow-hidden">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <MagnifyingGlass
                  size={20}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  placeholder="Buscar por lote ou produto..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleAll}
                className="flex items-center gap-2"
              >
                {selectedBatches.size === filteredBatches.length ? (
                  <CheckSquare size={18} weight="fill" />
                ) : (
                  <Square size={18} />
                )}
                {selectedBatches.size === filteredBatches.length ? 'Desmarcar' : 'Selecionar'} Todos
              </Button>
            </div>

            {selectedBatches.size > 0 && (
              <div className="flex items-center justify-between p-3 bg-primary/10 border border-primary rounded-lg">
                <span className="text-sm font-medium">
                  {selectedBatches.size} {selectedBatches.size === 1 ? 'lote selecionado' : 'lotes selecionados'}
                </span>
                <div className="flex gap-2">
                  <Button
                    onClick={handleThermalPrint}
                    disabled={isPrinting}
                    className="bg-primary hover:bg-primary/90"
                  >
                    <Lightning className="mr-2" size={18} weight="fill" />
                    {isPrinting ? 'Imprimindo...' : 'Impressora Térmica'}
                  </Button>
                  <Button
                    onClick={handlePrint}
                    disabled={isPrinting}
                    variant="outline"
                  >
                    <Printer className="mr-2" size={18} />
                    Impressora Normal
                  </Button>
                </div>
              </div>
            )}

            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedBatches.size === filteredBatches.length && filteredBatches.length > 0}
                          onCheckedChange={toggleAll}
                        />
                      </TableHead>
                      <TableHead>Lote</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead>Quantidade</TableHead>
                      <TableHead>Recebimento</TableHead>
                      <TableHead>Validade</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredBatches.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          {searchQuery
                            ? 'Nenhum lote encontrado'
                            : 'Nenhum lote cadastrado'}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredBatches.map((batch) => {
                        const product = getProductData(batch.productId);
                        const status = getExpirationStatus(batch.expirationDate);
                        const isSelected = selectedBatches.has(batch.id);

                        return (
                          <TableRow
                            key={batch.id}
                            className={`cursor-pointer ${isSelected ? 'bg-primary/5' : ''}`}
                            onClick={() => toggleBatch(batch.id)}
                          >
                            <TableCell>
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => toggleBatch(batch.id)}
                              />
                            </TableCell>
                            <TableCell className="font-mono font-medium">
                              {batch.batchNumber}
                            </TableCell>
                            <TableCell>{product?.name || 'Desconhecido'}</TableCell>
                            <TableCell className="font-mono">
                              {batch.quantity} {product?.unit || 'UN'}
                            </TableCell>
                            <TableCell className="text-sm">
                              {formatDate(batch.receivedDate)}
                            </TableCell>
                            <TableCell className="text-sm">
                              {batch.expirationDate ? formatDate(batch.expirationDate) : '-'}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  status.status === 'expired' || status.status === 'critical'
                                    ? 'destructive'
                                    : status.status === 'warning'
                                    ? 'default'
                                    : 'secondary'
                                }
                                className={
                                  status.status === 'warning'
                                    ? 'bg-accent text-accent-foreground'
                                    : ''
                                }
                              >
                                {status.label}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <div className="hidden print:block">
        <PrintableBatchLabels
          ref={printRef}
          batches={selectedBatchesData}
          products={products || []}
        />
      </div>
    </>
  );
}

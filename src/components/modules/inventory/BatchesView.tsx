import { useState, useMemo } from 'react';
import { useKV } from '@github/spark/hooks';
import { Plus, MagnifyingGlass, Package, Warning, Clock, Printer } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Product, ProductBatch } from '@/types';
import { sortBatchesByFEFO, getExpirationStatus, formatDate } from '@/lib/inventory';
import BatchEntryDialog from './BatchEntryDialog';
import BatchLabelDialog from './BatchLabelDialog';

export default function BatchesView() {
  const [products] = useKV<Product[]>('products', []);
  const [batches] = useKV<ProductBatch[]>('product-batches', []);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showEntryDialog, setShowEntryDialog] = useState(false);
  const [showLabelDialog, setShowLabelDialog] = useState(false);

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

    if (filterStatus !== 'all') {
      filtered = filtered.filter((batch) => {
        const status = getExpirationStatus(batch.expirationDate);
        return status.status === filterStatus;
      });
    }

    return sortBatchesByFEFO(filtered);
  }, [batches, products, searchQuery, filterStatus]);

  const getProductName = (productId: string) => {
    return products?.find((p) => p.id === productId)?.name || 'Desconhecido';
  };

  const getProductUnit = (productId: string) => {
    return products?.find((p) => p.id === productId)?.unit || 'UN';
  };

  const stats = useMemo(() => {
    const total = batches?.length || 0;
    const expired = batches?.filter(b => {
      const status = getExpirationStatus(b.expirationDate);
      return status.status === 'expired';
    }).length || 0;
    const critical = batches?.filter(b => {
      const status = getExpirationStatus(b.expirationDate);
      return status.status === 'critical';
    }).length || 0;
    const warning = batches?.filter(b => {
      const status = getExpirationStatus(b.expirationDate);
      return status.status === 'warning';
    }).length || 0;

    return { total, expired, critical, warning };
  }, [batches]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total de Lotes</p>
                <p className="text-2xl font-bold font-mono">{stats.total}</p>
              </div>
              <Package size={32} className="text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Vencidos</p>
                <p className="text-2xl font-bold font-mono text-destructive">{stats.expired}</p>
              </div>
              <Warning size={32} className="text-destructive" weight="fill" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Críticos (≤3 dias)</p>
                <p className="text-2xl font-bold font-mono text-destructive">{stats.critical}</p>
              </div>
              <Clock size={32} className="text-destructive" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Atenção (≤7 dias)</p>
                <p className="text-2xl font-bold font-mono text-accent">{stats.warning}</p>
              </div>
              <Clock size={32} className="text-accent" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2">
              <Package size={24} />
              Lotes (Ordenação FEFO)
            </CardTitle>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                onClick={() => setShowLabelDialog(true)}
                className="flex items-center gap-2"
              >
                <Printer size={20} />
                <span className="hidden sm:inline">Imprimir Etiquetas</span>
              </Button>
              <Button onClick={() => setShowEntryDialog(true)} className="bg-primary hover:bg-primary/90">
                <Plus className="mr-2" size={20} />
                Nova Entrada
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 mb-4 sm:flex-row">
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
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="expired">Vencidos</SelectItem>
                <SelectItem value="critical">Críticos (≤3d)</SelectItem>
                <SelectItem value="warning">Atenção (≤7d)</SelectItem>
                <SelectItem value="good">Dentro da validade</SelectItem>
                <SelectItem value="none">Sem validade</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lote</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead>Quantidade</TableHead>
                  <TableHead>Localização</TableHead>
                  <TableHead>Recebimento</TableHead>
                  <TableHead>Validade</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBatches.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      {searchQuery || filterStatus !== 'all' 
                        ? 'Nenhum lote encontrado com os filtros aplicados'
                        : 'Nenhum lote cadastrado. Registre a primeira entrada de estoque.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBatches.map((batch) => {
                    const status = getExpirationStatus(batch.expirationDate);
                    return (
                      <TableRow key={batch.id}>
                        <TableCell className="font-mono font-medium">
                          {batch.batchNumber}
                        </TableCell>
                        <TableCell>{getProductName(batch.productId)}</TableCell>
                        <TableCell className="font-mono">
                          {batch.quantity} {getProductUnit(batch.productId)}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {batch.location || '-'}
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
        </CardContent>
      </Card>

      <BatchEntryDialog
        open={showEntryDialog}
        onOpenChange={setShowEntryDialog}
      />
      <BatchLabelDialog
        open={showLabelDialog}
        onOpenChange={setShowLabelDialog}
      />
    </div>
  );
}

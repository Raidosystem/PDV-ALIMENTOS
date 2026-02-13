import { useState, useMemo } from 'react';
import { useKV } from '@github/spark/hooks';
import { 
  ArrowUp, 
  ArrowDown, 
  ArrowsLeftRight,
  ShoppingCart,
  Package,
  MagnifyingGlass
} from '@phosphor-icons/react';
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
import type { Product, StockMovement, StockMovementType } from '@/types';
import { formatDateTime } from '@/lib/inventory';

export default function MovementsView() {
  const [products] = useKV<Product[]>('products', []);
  const [movements] = useKV<StockMovement[]>('stock-movements', []);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  const filteredMovements = useMemo(() => {
    let filtered = [...(movements || [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    if (searchQuery) {
      filtered = filtered.filter((mov) => {
        const product = products?.find((p) => p.id === mov.productId);
        return (
          product?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          mov.reason?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          mov.reference?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      });
    }

    if (filterType !== 'all') {
      filtered = filtered.filter((mov) => mov.type === filterType);
    }

    return filtered;
  }, [movements, products, searchQuery, filterType]);

  const getProductName = (productId: string) => {
    return products?.find((p) => p.id === productId)?.name || 'Produto desconhecido';
  };

  const getProductUnit = (productId: string) => {
    return products?.find((p) => p.id === productId)?.unit || 'UN';
  };

  const getMovementIcon = (type: StockMovementType) => {
    switch (type) {
      case 'entry':
        return <ArrowDown size={18} className="text-secondary" />;
      case 'exit':
        return <ArrowUp size={18} className="text-destructive" />;
      case 'sale':
        return <ShoppingCart size={18} className="text-primary" />;
      case 'adjustment':
        return <ArrowsLeftRight size={18} className="text-accent" />;
      case 'return':
        return <Package size={18} className="text-secondary" />;
      default:
        return <ArrowsLeftRight size={18} />;
    }
  };

  const getMovementLabel = (type: StockMovementType) => {
    switch (type) {
      case 'entry':
        return 'Entrada';
      case 'exit':
        return 'Saída';
      case 'sale':
        return 'Venda';
      case 'adjustment':
        return 'Ajuste';
      case 'return':
        return 'Devolução';
      default:
        return type;
    }
  };

  const stats = useMemo(() => {
    const entries = movements?.filter(m => m.type === 'entry').length || 0;
    const exits = movements?.filter(m => m.type === 'exit').length || 0;
    const sales = movements?.filter(m => m.type === 'sale').length || 0;
    const adjustments = movements?.filter(m => m.type === 'adjustment').length || 0;

    return { entries, exits, sales, adjustments };
  }, [movements]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Entradas</p>
                <p className="text-2xl font-bold font-mono">{stats.entries}</p>
              </div>
              <ArrowDown size={32} className="text-secondary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Saídas</p>
                <p className="text-2xl font-bold font-mono">{stats.exits}</p>
              </div>
              <ArrowUp size={32} className="text-destructive" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Vendas</p>
                <p className="text-2xl font-bold font-mono">{stats.sales}</p>
              </div>
              <ShoppingCart size={32} className="text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Ajustes</p>
                <p className="text-2xl font-bold font-mono">{stats.adjustments}</p>
              </div>
              <ArrowsLeftRight size={32} className="text-accent" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowsLeftRight size={24} />
            Histórico de Movimentações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 mb-4 sm:flex-row">
            <div className="relative flex-1">
              <MagnifyingGlass
                size={20}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                placeholder="Buscar movimentação..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="entry">Entradas</SelectItem>
                <SelectItem value="exit">Saídas</SelectItem>
                <SelectItem value="sale">Vendas</SelectItem>
                <SelectItem value="adjustment">Ajustes</SelectItem>
                <SelectItem value="return">Devoluções</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                  <TableHead className="text-right">Estoque Anterior</TableHead>
                  <TableHead className="text-right">Estoque Novo</TableHead>
                  <TableHead>Motivo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMovements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      {searchQuery || filterType !== 'all'
                        ? 'Nenhuma movimentação encontrada'
                        : 'Nenhuma movimentação registrada'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMovements.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell className="text-sm">
                        {formatDateTime(movement.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="flex items-center gap-1 w-fit">
                          {getMovementIcon(movement.type)}
                          <span>{getMovementLabel(movement.type)}</span>
                        </Badge>
                      </TableCell>
                      <TableCell>{getProductName(movement.productId)}</TableCell>
                      <TableCell className="text-right font-mono">
                        <span
                          className={
                            movement.type === 'entry' || movement.type === 'return'
                              ? 'text-secondary'
                              : movement.type === 'exit' || movement.type === 'sale'
                              ? 'text-destructive'
                              : ''
                          }
                        >
                          {movement.type === 'entry' || movement.type === 'return' ? '+' : '-'}
                          {movement.quantity} {getProductUnit(movement.productId)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">
                        {movement.previousStock}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {movement.newStock}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                        {movement.reason || '-'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

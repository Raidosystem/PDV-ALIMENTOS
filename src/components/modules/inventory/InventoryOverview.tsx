import { useMemo } from 'react';
import { useKV } from '@github/spark/hooks';
import { 
  Package, 
  Warning, 
  TrendUp, 
  TrendDown,
  Cube,
  Clock
} from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Product, ProductBatch } from '@/types';
import { generateInventoryAlerts, getExpirationStatus, formatDate } from '@/lib/inventory';

export default function InventoryOverview() {
  const [products] = useKV<Product[]>('products', []);
  const [batches] = useKV<ProductBatch[]>('product-batches', []);

  const stats = useMemo(() => {
    const totalProducts = products?.length || 0;
    const totalStock = products?.reduce((sum, p) => sum + p.stock, 0) || 0;
    const lowStock = products?.filter(p => p.stock <= p.minStock).length || 0;
    const outOfStock = products?.filter(p => p.stock === 0).length || 0;
    
    const alerts = generateInventoryAlerts(batches || [], products || []);
    const critical = alerts.filter(a => a.severity === 'critical').length;
    const warnings = alerts.filter(a => a.severity === 'warning').length;

    const expiringBatches = (batches || [])
      .filter(b => b.expirationDate)
      .map(b => ({ ...b, status: getExpirationStatus(b.expirationDate) }))
      .filter(b => b.status.status === 'critical' || b.status.status === 'warning')
      .sort((a, b) => (a.status.daysRemaining || 0) - (b.status.daysRemaining || 0))
      .slice(0, 5);

    return {
      totalProducts,
      totalStock,
      lowStock,
      outOfStock,
      critical,
      warnings,
      expiringBatches,
    };
  }, [products, batches]);

  const getProductName = (productId: string) => {
    return products?.find(p => p.id === productId)?.name || 'Produto desconhecido';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total de Produtos
            </CardTitle>
            <Package className="text-primary" size={20} />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono">{stats.totalProducts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.totalStock.toFixed(0)} unidades em estoque
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Alertas Críticos
            </CardTitle>
            <Warning className="text-destructive" size={20} weight="fill" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-destructive">{stats.critical}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.warnings} avisos adicionais
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Estoque Baixo
            </CardTitle>
            <TrendDown className="text-accent" size={20} />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-accent">{stats.lowStock}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.outOfStock} sem estoque
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total em Lotes
            </CardTitle>
            <Cube className="text-secondary" size={20} />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono">{batches?.length || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Controle FEFO ativo
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock size={24} className="text-destructive" />
            Vencimentos Próximos (FEFO)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.expiringBatches.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <TrendUp size={48} className="mx-auto mb-2 opacity-50" />
              <p>Nenhum lote próximo do vencimento</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.expiringBatches.map((batch) => {
                const product = products?.find(p => p.id === batch.productId);
                return (
                  <div
                    key={batch.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border"
                  >
                    <div className="flex-1">
                      <div className="font-medium">{getProductName(batch.productId)}</div>
                      <div className="text-sm text-muted-foreground">
                        Lote: {batch.batchNumber} • {batch.quantity} {product?.unit || 'UN'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {batch.expirationDate ? formatDate(batch.expirationDate) : '-'}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {batch.status.label}
                        </div>
                      </div>
                      <Badge
                        variant={
                          batch.status.status === 'expired' || batch.status.status === 'critical'
                            ? 'destructive'
                            : 'default'
                        }
                        className={
                          batch.status.status === 'warning'
                            ? 'bg-accent text-accent-foreground'
                            : ''
                        }
                      >
                        {batch.status.status === 'expired' ? 'Vencido' : 'Urgente'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

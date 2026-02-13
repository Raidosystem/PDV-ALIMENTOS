import { useMemo } from 'react';
import { useKV } from '@github/spark/hooks';
import { 
  Warning, 
  Clock, 
  TrendDown, 
  Package,
  X
} from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Product, ProductBatch, InventoryAlert } from '@/types';
import { generateInventoryAlerts, formatDate } from '@/lib/inventory';

export default function AlertsView() {
  const [products] = useKV<Product[]>('products', []);
  const [batches] = useKV<ProductBatch[]>('product-batches', []);

  const alerts = useMemo(() => {
    return generateInventoryAlerts(batches || [], products || []);
  }, [batches, products]);

  const criticalAlerts = alerts.filter(a => a.severity === 'critical');
  const warningAlerts = alerts.filter(a => a.severity === 'warning');

  const getProductDetails = (productId: string) => {
    return products?.find(p => p.id === productId);
  };

  const getBatchDetails = (batchId?: string) => {
    if (!batchId) return null;
    return batches?.find(b => b.id === batchId);
  };

  const getAlertIcon = (type: InventoryAlert['type'], severity: InventoryAlert['severity']) => {
    if (type === 'expired' || type === 'expiration') {
      return <Clock size={24} className={severity === 'critical' ? 'text-destructive' : 'text-accent'} />;
    }
    if (type === 'out_of_stock') {
      return <Package size={24} className="text-destructive" />;
    }
    if (type === 'low_stock') {
      return <TrendDown size={24} className="text-accent" />;
    }
    return <Warning size={24} />;
  };

  const renderAlertCard = (alert: InventoryAlert) => {
    const product = getProductDetails(alert.productId);
    const batch = getBatchDetails(alert.batchId);

    return (
      <Card
        key={alert.id}
        className={`border-l-4 ${
          alert.severity === 'critical'
            ? 'border-l-destructive bg-destructive/5'
            : alert.severity === 'warning'
            ? 'border-l-accent bg-accent/5'
            : 'border-l-border'
        }`}
      >
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="mt-1">
              {getAlertIcon(alert.type, alert.severity)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <h4 className="font-semibold">{product?.name || 'Produto desconhecido'}</h4>
                  <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                </div>
                <Badge
                  variant={alert.severity === 'critical' ? 'destructive' : 'default'}
                  className={alert.severity === 'warning' ? 'bg-accent text-accent-foreground' : ''}
                >
                  {alert.severity === 'critical' ? 'Crítico' : 'Atenção'}
                </Badge>
              </div>
              
              {batch && (
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-3">
                  <div>
                    <span className="font-medium">Lote:</span> {batch.batchNumber}
                  </div>
                  <div>
                    <span className="font-medium">Quantidade:</span> {batch.quantity} {product?.unit}
                  </div>
                  {batch.location && (
                    <div>
                      <span className="font-medium">Local:</span> {batch.location}
                    </div>
                  )}
                  {batch.expirationDate && (
                    <div>
                      <span className="font-medium">Validade:</span> {formatDate(batch.expirationDate)}
                    </div>
                  )}
                </div>
              )}

              {!batch && product && (alert.type === 'low_stock' || alert.type === 'out_of_stock') && (
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-3">
                  <div>
                    <span className="font-medium">Estoque atual:</span> {product.stock} {product.unit}
                  </div>
                  <div>
                    <span className="font-medium">Estoque mínimo:</span> {product.minStock} {product.unit}
                  </div>
                  {product.location && (
                    <div>
                      <span className="font-medium">Local:</span> {product.location}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total de Alertas</p>
                <p className="text-2xl font-bold font-mono">{alerts.length}</p>
              </div>
              <Warning size={32} className="text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Críticos</p>
                <p className="text-2xl font-bold font-mono text-destructive">{criticalAlerts.length}</p>
              </div>
              <Warning size={32} className="text-destructive" weight="fill" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Atenção</p>
                <p className="text-2xl font-bold font-mono text-accent">{warningAlerts.length}</p>
              </div>
              <Clock size={32} className="text-accent" />
            </div>
          </CardContent>
        </Card>
      </div>

      {criticalAlerts.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Warning size={24} className="text-destructive" weight="fill" />
            <h2 className="text-xl font-semibold">Alertas Críticos</h2>
            <Badge variant="destructive" className="ml-2">
              {criticalAlerts.length}
            </Badge>
          </div>
          <div className="space-y-3">
            {criticalAlerts.map(renderAlertCard)}
          </div>
        </div>
      )}

      {warningAlerts.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock size={24} className="text-accent" />
            <h2 className="text-xl font-semibold">Avisos</h2>
            <Badge className="ml-2 bg-accent text-accent-foreground">
              {warningAlerts.length}
            </Badge>
          </div>
          <div className="space-y-3">
            {warningAlerts.map(renderAlertCard)}
          </div>
        </div>
      )}

      {alerts.length === 0 && (
        <Card className="bg-card border-border">
          <CardContent className="py-12 text-center">
            <Package size={64} className="mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum alerta no momento</h3>
            <p className="text-muted-foreground">
              Todos os produtos estão com estoque adequado e dentro da validade
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

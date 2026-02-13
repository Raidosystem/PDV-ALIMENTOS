import { useEffect, useState } from 'react';
import { useKV } from '@github/spark/hooks';
import { 
  TrendUp, 
  CurrencyCircleDollar, 
  Receipt, 
  Warning, 
  Package,
  ShoppingCart,
  Clock,
  Printer
} from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { Module } from '@/App';
import type { DashboardMetrics, Sale, Product, ProductBatch } from '@/types';
import { generateInventoryAlerts } from '@/lib/inventory';
import BatchLabelDialog from './inventory/BatchLabelDialog';

interface DashboardProps {
  onNavigate: (module: Module) => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const [sales] = useKV<Sale[]>('sales', []);
  const [products] = useKV<Product[]>('products', []);
  const [batches] = useKV<ProductBatch[]>('product-batches', []);
  const [showLabelDialog, setShowLabelDialog] = useState(false);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    todaySales: 0,
    todayRevenue: 0,
    todayProfit: 0,
    averageTicket: 0,
    expiringProducts: 0,
    lowStockProducts: 0,
    pendingReceivables: 0,
  });

  useEffect(() => {
    if (!sales || !products) return;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySales = sales.filter(sale => {
      const saleDate = new Date(sale.createdAt);
      saleDate.setHours(0, 0, 0, 0);
      return saleDate.getTime() === today.getTime() && sale.status === 'completed';
    });

    const revenue = todaySales.reduce((sum, sale) => sum + sale.total, 0);
    const profit = todaySales.reduce((sum, sale) => {
      const cost = sale.items.reduce((itemSum, item) => 
        itemSum + (item.product.cost * item.quantity), 0
      );
      return sum + (sale.total - cost);
    }, 0);

    const lowStock = products.filter(p => p.stock <= p.minStock && p.active).length;
    
    const alerts = generateInventoryAlerts(batches || [], products || []);
    const expiringCount = alerts.filter(a => 
      a.type === 'expiration' || a.type === 'expired'
    ).length;

    setMetrics({
      todaySales: todaySales.length,
      todayRevenue: revenue,
      todayProfit: profit,
      averageTicket: todaySales.length > 0 ? revenue / todaySales.length : 0,
      expiringProducts: expiringCount,
      lowStockProducts: lowStock,
      pendingReceivables: 0,
    });
  }, [sales, products, batches]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Painel de Controle</h1>
        <p className="text-muted-foreground mt-1">
          Visão geral do seu negócio
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Receipt size={18} />
              Vendas Hoje
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono">{metrics.todaySales}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Ticket médio: {formatCurrency(metrics.averageTicket)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CurrencyCircleDollar size={18} />
              Faturamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-secondary">
              {formatCurrency(metrics.todayRevenue)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Hoje
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendUp size={18} />
              Lucro Bruto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-secondary">
              {formatCurrency(metrics.todayProfit)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Margem: {metrics.todayRevenue > 0 
                ? ((metrics.todayProfit / metrics.todayRevenue) * 100).toFixed(1)
                : 0}%
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Package size={18} />
              Estoque Baixo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-accent">
              {metrics.lowStockProducts}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Produtos abaixo do mínimo
            </p>
          </CardContent>
        </Card>
      </div>

      {metrics.expiringProducts > 0 && (
        <Alert className="border-destructive/50 bg-destructive/10">
          <Clock className="h-4 w-4 text-destructive" />
          <AlertDescription className="text-destructive-foreground">
            Você tem {metrics.expiringProducts} lote(s) próximo(s) do vencimento. 
            <Button 
              variant="link" 
              className="text-destructive hover:text-destructive/80 p-0 ml-1"
              onClick={() => onNavigate('inventory')}
            >
              Ver alertas
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {metrics.lowStockProducts > 0 && (
        <Alert className="border-accent/50 bg-accent/10">
          <Warning className="h-4 w-4 text-accent" />
          <AlertDescription className="text-accent-foreground">
            Você tem {metrics.lowStockProducts} produto(s) com estoque baixo. 
            <Button 
              variant="link" 
              className="text-accent hover:text-accent/80 p-0 ml-1"
              onClick={() => onNavigate('inventory')}
            >
              Ver detalhes
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button 
              className="w-full justify-start bg-primary hover:bg-primary/90 text-primary-foreground"
              onClick={() => onNavigate('pos')}
            >
              <ShoppingCart className="mr-2" size={20} />
              Nova Venda (F2)
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => setShowLabelDialog(true)}
            >
              <Printer className="mr-2" size={20} />
              Imprimir Etiquetas
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onNavigate('products')}
            >
              <Package className="mr-2" size={20} />
              Cadastrar Produto
            </Button>
            <Button 
              className="w-full justify-start" 
              variant="outline"
              onClick={() => onNavigate('register')}
            >
              <Receipt className="mr-2" size={20} />
              Abrir Caixa
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Últimas Vendas</CardTitle>
          </CardHeader>
          <CardContent>
            {!sales || sales.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma venda registrada ainda
              </p>
            ) : (
              <div className="space-y-3">
                {sales.slice(0, 5).reverse().map((sale) => (
                  <div 
                    key={sale.id} 
                    className="flex justify-between items-center text-sm"
                  >
                    <span className="text-muted-foreground">
                      {sale.saleNumber}
                    </span>
                    <span className="font-mono font-semibold text-secondary">
                      {formatCurrency(sale.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <BatchLabelDialog
        open={showLabelDialog}
        onOpenChange={setShowLabelDialog}
      />
    </div>
  );
}

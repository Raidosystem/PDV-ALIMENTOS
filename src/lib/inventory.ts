import { ProductBatch, InventoryAlert } from '@/types';

export function sortBatchesByFEFO(batches: ProductBatch[]): ProductBatch[] {
  return [...batches].sort((a, b) => {
    if (!a.expirationDate && !b.expirationDate) {
      return new Date(a.receivedDate).getTime() - new Date(b.receivedDate).getTime();
    }
    if (!a.expirationDate) return 1;
    if (!b.expirationDate) return -1;
    return new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime();
  });
}

export function getDaysUntilExpiration(expirationDate: Date): number {
  const now = new Date();
  const expiry = new Date(expirationDate);
  const diffTime = expiry.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getExpirationStatus(expirationDate?: Date): {
  status: 'expired' | 'critical' | 'warning' | 'good' | 'none';
  daysRemaining: number | null;
  label: string;
} {
  if (!expirationDate) {
    return { status: 'none', daysRemaining: null, label: 'Sem validade' };
  }

  const days = getDaysUntilExpiration(expirationDate);

  if (days < 0) {
    return { status: 'expired', daysRemaining: days, label: 'Vencido' };
  }
  if (days === 0) {
    return { status: 'critical', daysRemaining: 0, label: 'Vence hoje' };
  }
  if (days === 1) {
    return { status: 'critical', daysRemaining: 1, label: 'Vence amanhã' };
  }
  if (days <= 3) {
    return { status: 'critical', daysRemaining: days, label: `${days} dias` };
  }
  if (days <= 7) {
    return { status: 'warning', daysRemaining: days, label: `${days} dias` };
  }

  return { status: 'good', daysRemaining: days, label: `${days} dias` };
}

export function generateInventoryAlerts(
  batches: ProductBatch[],
  products: Array<{ id: string; name: string; stock: number; minStock: number }>
): InventoryAlert[] {
  const alerts: InventoryAlert[] = [];

  batches.forEach(batch => {
    if (!batch.expirationDate) return;

    const status = getExpirationStatus(batch.expirationDate);
    const product = products.find(p => p.id === batch.productId);
    
    if (!product) return;

    if (status.status === 'expired') {
      alerts.push({
        id: `exp-${batch.id}`,
        type: 'expired',
        productId: batch.productId,
        batchId: batch.id,
        severity: 'critical',
        message: `${product.name} - Lote ${batch.batchNumber} vencido`,
        createdAt: new Date(),
      });
    } else if (status.status === 'critical') {
      alerts.push({
        id: `exp-${batch.id}`,
        type: 'expiration',
        productId: batch.productId,
        batchId: batch.id,
        severity: 'critical',
        message: `${product.name} - Lote ${batch.batchNumber} vence em ${status.daysRemaining} dia(s)`,
        createdAt: new Date(),
      });
    } else if (status.status === 'warning') {
      alerts.push({
        id: `exp-${batch.id}`,
        type: 'expiration',
        productId: batch.productId,
        batchId: batch.id,
        severity: 'warning',
        message: `${product.name} - Lote ${batch.batchNumber} vence em ${status.daysRemaining} dias`,
        createdAt: new Date(),
      });
    }
  });

  products.forEach(product => {
    if (product.stock === 0) {
      alerts.push({
        id: `stock-${product.id}`,
        type: 'out_of_stock',
        productId: product.id,
        severity: 'critical',
        message: `${product.name} - Sem estoque`,
        createdAt: new Date(),
      });
    } else if (product.stock <= product.minStock) {
      alerts.push({
        id: `stock-${product.id}`,
        type: 'low_stock',
        productId: product.id,
        severity: 'warning',
        message: `${product.name} - Estoque baixo (${product.stock} unidades)`,
        createdAt: new Date(),
      });
    }
  });

  return alerts.sort((a, b) => {
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });
}

export function allocateStockFEFO(
  batches: ProductBatch[],
  quantityNeeded: number
): Array<{ batch: ProductBatch; quantity: number }> {
  const sortedBatches = sortBatchesByFEFO(batches.filter(b => b.quantity > 0));
  const allocations: Array<{ batch: ProductBatch; quantity: number }> = [];
  let remaining = quantityNeeded;

  for (const batch of sortedBatches) {
    if (remaining <= 0) break;

    const allocate = Math.min(batch.quantity, remaining);
    allocations.push({ batch, quantity: allocate });
    remaining -= allocate;
  }

  return allocations;
}

export function formatBatchNumber(): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `L${year}${month}${day}-${random}`;
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat('pt-BR').format(new Date(date));
}

export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(date));
}

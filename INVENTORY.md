# 📦 Inventory Module Documentation

## Overview

The Inventory module provides complete stock management with FEFO (First Expired, First Out) logic, batch tracking, expiration alerts, and comprehensive audit trails. This is essential for businesses dealing with perishable goods like fish markets, butcher shops, and grocery stores.

## Key Features

### 🎯 FEFO (First Expired, First Out)
- Automatic sorting of batches by expiration date
- Ensures oldest/nearest expiry items are sold first
- Critical for food safety and waste reduction
- Visual indicators for expiration status

### 🔔 Smart Alerts System
- **Critical (Red)**: Expired or expires within 3 days
- **Warning (Yellow)**: Expires within 7 days
- **Low Stock**: Product quantity at or below minimum
- **Out of Stock**: Product quantity is zero

### 📊 Four Main Views

#### 1. Overview (Visão Geral)
- KPI cards: Total products, critical alerts, low stock, total batches
- Top 5 expiring batches with FEFO order
- Real-time statistics

#### 2. Batches (Lotes)
- Complete batch list sorted by FEFO
- Filter by expiration status
- Search by batch number or product
- Register new entries with automatic batch generation
- Location tracking (Freezer 1, Freezer 2, Display, etc.)

#### 3. Movements (Movimentações)
- Complete audit trail of all stock changes
- Movement types:
  - **Entry** (Entrada): New stock received
  - **Exit** (Saída): Manual removal
  - **Sale** (Venda): Sold through POS
  - **Adjustment** (Ajuste): Manual correction with mandatory reason
  - **Return** (Devolução): Customer return
- Shows previous stock, quantity changed, and new stock
- Filterable by type and searchable

#### 4. Alerts (Alertas)
- Consolidated view of all critical issues
- Grouped by severity (Critical / Warning)
- Shows product details, batch info, location
- Direct action buttons to resolve issues

## Usage Guide

### Registering Stock Entry

1. Click **"Nova Entrada"** button
2. Select the product from dropdown
3. Enter or modify batch number (auto-generated format: `L250115-001`)
4. Enter quantity in product's unit (KG, UN, etc.)
5. Enter expiration date (required if product controls expiration)
6. Optionally enter storage location
7. Click **"Registrar Entrada"**

The system will:
- Create the batch record
- Update product stock (previous + new quantity)
- Log the movement in history
- Sort batch into FEFO queue
- Generate alerts if needed

### Adjusting Stock

1. Click **"Ajustar"** button
2. Select product
3. Choose adjustment type (Add + or Subtract -)
4. Enter quantity
5. **Mandatory**: Enter reason for adjustment
6. See preview of new stock level
7. Click **"Confirmar Ajuste"**

Use adjustments for:
- Physical inventory counts
- Damaged products
- Data entry errors
- Theft/loss
- Quality control rejections

### Batch Number Format

Auto-generated format: `L{YY}{MM}{DD}-{###}`
- `L` = Lote (Batch)
- `YY` = Year (2 digits)
- `MM` = Month (2 digits)
- `DD` = Day (2 digits)
- `###` = Random 3-digit number

Example: `L250115-234` = Batch from January 15, 2025

### Expiration Status Logic

```
Expired (< 0 days) → Critical (Red)
Today (0 days) → Critical (Red) "Vence hoje"
1 day → Critical (Red) "Vence amanhã"
2-3 days → Critical (Red) "X dias"
4-7 days → Warning (Yellow) "X dias"
8+ days → Good (Green) "X dias"
No expiration → None (Gray) "Sem validade"
```

## Data Structure

### ProductBatch
```typescript
{
  id: string;
  productId: string;
  batchNumber: string;
  quantity: number;
  expirationDate?: Date;
  receivedDate: Date;
  location?: string;
}
```

### StockMovement
```typescript
{
  id: string;
  productId: string;
  batchId?: string;
  type: 'entry' | 'exit' | 'adjustment' | 'sale' | 'return';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  reference?: string;
  operatorId: string;
  createdAt: Date;
}
```

### InventoryAlert
```typescript
{
  id: string;
  type: 'expiration' | 'expired' | 'low_stock' | 'out_of_stock';
  productId: string;
  batchId?: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  createdAt: Date;
  dismissedAt?: Date;
}
```

## Integration with Other Modules

### Dashboard
- Shows count of expiring products
- Displays low stock alerts
- Quick navigation to inventory alerts

### Products
- Product configuration determines inventory behavior:
  - `controlsExpiration`: If true, batch expiration date is required
  - `controlsBatch`: If true, uses batch tracking
  - `minStock`: Threshold for low stock alerts
  - `location`: Default storage location

### POS (Point of Sale)
- Future integration: Auto-select oldest batch via FEFO
- Prevent sale of expired products (or require override)
- Update stock and create movement records on sale

## Utility Functions

Located in `/src/lib/inventory.ts`:

### `sortBatchesByFEFO(batches)`
Sorts batches by expiration date (earliest first), then by received date.

### `getExpirationStatus(expirationDate)`
Returns status object with severity level and label.

### `generateInventoryAlerts(batches, products)`
Creates alert objects for expiring batches and low/out of stock products.

### `allocateStockFEFO(batches, quantityNeeded)`
Allocates quantity across batches following FEFO order.

### `formatBatchNumber()`
Generates auto-formatted batch number: `L{date}-{random}`.

## Best Practices

### For Fish Markets / Perishable Goods
1. **Always enter expiration dates** for perishable items
2. **Use specific locations** (Freezer 1, Vitrine, etc.) for better tracking
3. **Check alerts daily** - act on critical (≤3 days) items immediately
4. **Regular physical counts** - use adjustment feature to match reality
5. **Train staff on FEFO** - oldest items must be sold first

### Data Integrity
1. **Use adjustments with clear reasons** - maintains audit trail
2. **Don't manually edit stock values** - always use Entry/Exit/Adjustment
3. **Keep batch numbers unique** - use auto-generation
4. **Review movements regularly** - catch errors early

### Performance Tips
1. Archive old batches (expired + sold out) periodically
2. Use filters and search instead of scrolling long lists
3. Set realistic minimum stock levels to reduce alert noise

## Future Enhancements

Planned features (not yet implemented):
- [ ] Batch exit/transfer between locations
- [ ] Inventory count sheets with variance reports
- [ ] Print batch labels with QR codes
- [ ] Auto-create purchase orders when stock low
- [ ] Historical stock value reports (cost basis)
- [ ] Integration with scale for weighted products
- [ ] Mobile app for warehouse staff
- [ ] Barcode scanning for batch tracking

## Troubleshooting

**Q: Batch not appearing in list?**  
A: Check if filters are applied. Click "Todos os status" to see all batches.

**Q: Stock quantity doesn't match physical count?**  
A: Use Adjustment feature with reason "Physical inventory count" to correct.

**Q: Alert not showing for expiring batch?**  
A: Alerts are generated automatically. Refresh the page or check the Alerts tab.

**Q: Can I delete a batch?**  
A: Not currently supported to maintain audit integrity. Use adjustment to zero out if needed.

**Q: How to handle partial batch usage?**  
A: Future feature. Currently tracked at product level, not batch-specific depletion.

## Support

For issues or questions about the Inventory module, check:
1. This documentation
2. PRD.md in project root for system design
3. Source code in `/src/components/modules/inventory/`
4. Utility functions in `/src/lib/inventory.ts`

export type ProductUnit = 'UN' | 'KG' | 'G' | 'L' | 'ML';

export type CustomerType = 'retail' | 'wholesale';

export type PaymentMethod = 'cash' | 'debit' | 'credit' | 'pix' | 'account';

export interface Product {
  id: string;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  categoryId?: string;
  unit: ProductUnit;
  isByWeight: boolean;
  controlsExpiration: boolean;
  controlsBatch: boolean;
  retailPrice: number;
  wholesalePrice: number;
  cost: number;
  stock: number;
  minStock: number;
  location?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductBatch {
  id: string;
  productId: string;
  batchNumber: string;
  quantity: number;
  expirationDate?: Date;
  receivedDate: Date;
  location?: string;
}

export interface Customer {
  id: string;
  name: string;
  documentType: 'cpf' | 'cnpj';
  document: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  type: CustomerType;
  creditLimit?: number;
  currentDebt: number;
  active: boolean;
  createdAt: Date;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  weight?: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
  batchId?: string;
}

export interface Payment {
  method: PaymentMethod;
  amount: number;
  reference?: string;
}

export interface Sale {
  id: string;
  saleNumber: string;
  customerId?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  payments: Payment[];
  operatorId: string;
  registerId: string;
  status: 'completed' | 'cancelled' | 'pending';
  fiscalStatus?: 'pending' | 'authorized' | 'denied' | 'cancelled';
  nfceKey?: string;
  createdAt: Date;
  cancelledAt?: Date;
  cancelReason?: string;
}

export interface CashRegister {
  id: string;
  name: string;
  openedAt?: Date;
  closedAt?: Date;
  openingBalance: number;
  closingBalance?: number;
  operatorId?: string;
  status: 'closed' | 'open';
}

export interface CashMovement {
  id: string;
  registerId: string;
  type: 'in' | 'out' | 'sale';
  amount: number;
  description: string;
  operatorId: string;
  createdAt: Date;
}

export interface DashboardMetrics {
  todaySales: number;
  todayRevenue: number;
  todayProfit: number;
  averageTicket: number;
  expiringProducts: number;
  lowStockProducts: number;
  pendingReceivables: number;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
}

export interface Supplier {
  id: string;
  name: string;
  document: string;
  email?: string;
  phone?: string;
  active: boolean;
}

export type StockMovementType = 'entry' | 'exit' | 'adjustment' | 'sale' | 'return';

export interface StockMovement {
  id: string;
  productId: string;
  batchId?: string;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  reference?: string;
  operatorId: string;
  createdAt: Date;
}

export interface InventoryAlert {
  id: string;
  type: 'expiration' | 'expired' | 'low_stock' | 'out_of_stock';
  productId: string;
  batchId?: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  createdAt: Date;
  dismissedAt?: Date;
}

export type LabelField = 
  | 'productName'
  | 'weight'
  | 'pricePerKg'
  | 'total'
  | 'barcode'
  | 'qrcode'
  | 'batchNumber'
  | 'expirationDate'
  | 'receivedDate'
  | 'location'
  | 'sku'
  | 'category'
  | 'companyName'
  | 'companyLogo'
  | 'nutritionalInfo'
  | 'origin'
  | 'instructions';

export interface LabelTemplate {
  id: string;
  name: string;
  description?: string;
  productType?: string;
  paperWidth: 58 | 80;
  fields: LabelField[];
  customText?: string;
  fontSize: 'small' | 'medium' | 'large';
  includeBorder: boolean;
  includeDateTime: boolean;
  barcodeType: 'ean13' | 'qrcode' | 'none';
  layout: 'compact' | 'standard' | 'detailed';
  headerText?: string;
  footerText?: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

import { useState, useEffect } from 'react';
import { useKV } from '@github/spark/hooks';
import { 
  Barcode, 
  Scales, 
  Plus, 
  Minus, 
  Trash, 
  X,
  Check,
  Printer
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import type { Product, CartItem, Sale, Payment, PaymentMethod } from '@/types';
import WeightLabelDialog from './pos/WeightLabelDialog';
import { thermalPrinter } from '@/lib/thermal-printer';

export default function POS() {
  const [products] = useKV<Product[]>('products', []);
  const [sales, setSales] = useKV<Sale[]>('sales', []);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [isPrintingReceipt, setIsPrintingReceipt] = useState(false);

  const filteredProducts = (products || []).filter(p => 
    p.active && (
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const addToCart = (product: Product, quantity: number = 1, itemWeight?: number) => {
    if (product.isByWeight && !itemWeight) {
      setSelectedProduct(product);
      return;
    }

    const unitPrice = product.retailPrice;
    const finalQuantity = product.isByWeight ? itemWeight || 1 : quantity;
    const subtotal = unitPrice * finalQuantity;

    const existingItem = cart.find(item => item.product.id === product.id);
    
    if (existingItem && !product.isByWeight) {
      setCart(currentCart =>
        currentCart.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity, subtotal: (item.quantity + quantity) * unitPrice }
            : item
        )
      );
    } else {
      const newItem: CartItem = {
        id: `${Date.now()}-${Math.random()}`,
        product,
        quantity: finalQuantity,
        weight: itemWeight,
        unitPrice,
        discount: 0,
        subtotal,
      };
      setCart(currentCart => [...currentCart, newItem]);
    }

    setSearchQuery('');
    toast.success('Produto adicionado');
  };

  const handleWeightConfirm = (weight: number) => {
    if (selectedProduct) {
      addToCart(selectedProduct, 1, weight);
      setSelectedProduct(null);
    }
  };

  const removeFromCart = (itemId: string) => {
    setCart(currentCart => currentCart.filter(item => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    setCart(currentCart =>
      currentCart.map(item =>
        item.id === itemId
          ? { ...item, quantity: newQuantity, subtotal: newQuantity * item.unitPrice }
          : item
      )
    );
  };

  const calculateTotal = () => {
    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    return subtotal - discount;
  };

  const completeSale = () => {
    if (cart.length === 0) {
      toast.error('Carrinho vazio');
      return;
    }

    const total = calculateTotal();
    const saleNumber = `V${Date.now().toString().slice(-8)}`;

    const payment: Payment = {
      method: paymentMethod,
      amount: total,
    };

    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      saleNumber,
      items: cart,
      subtotal: cart.reduce((sum, item) => sum + item.subtotal, 0),
      discount,
      total,
      payments: [payment],
      operatorId: 'operator-1',
      registerId: 'register-1',
      status: 'completed',
      createdAt: new Date(),
    };

    setSales((currentSales) => [...(currentSales || []), newSale]);
    
    setCart([]);
    setDiscount(0);
    setSearchQuery('');
    
    toast.success(`Venda ${saleNumber} finalizada!`);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const handlePrintReceipt = async (sale: Sale) => {
    setIsPrintingReceipt(true);
    try {
      await thermalPrinter.printReceipt(sale);
      toast.success('Comprovante impresso com sucesso!');
    } catch (error: any) {
      toast.error('Erro ao imprimir: ' + error.message);
      console.error('Print error:', error);
    } finally {
      setIsPrintingReceipt(false);
    }
  };

  const completeSaleAndPrint = async () => {
    if (cart.length === 0) {
      toast.error('Carrinho vazio');
      return;
    }

    const total = calculateTotal();
    const saleNumber = `V${Date.now().toString().slice(-8)}`;

    const payment: Payment = {
      method: paymentMethod,
      amount: total,
    };

    const newSale: Sale = {
      id: `sale-${Date.now()}`,
      saleNumber,
      items: cart,
      subtotal: cart.reduce((sum, item) => sum + item.subtotal, 0),
      discount,
      total,
      payments: [payment],
      operatorId: 'operator-1',
      registerId: 'register-1',
      status: 'completed',
      createdAt: new Date(),
    };

    setSales((currentSales) => [...(currentSales || []), newSale]);
    
    await handlePrintReceipt(newSale);
    
    setCart([]);
    setDiscount(0);
    setSearchQuery('');
    
    toast.success(`Venda ${saleNumber} finalizada!`);
  };

  return (
    <>
      <WeightLabelDialog
        open={!!selectedProduct}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
        product={selectedProduct}
        onConfirm={handleWeightConfirm}
      />
      
      <div className="h-full flex gap-6">
        <div className="flex-1 space-y-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">PDV - Ponto de Venda</h1>
            <p className="text-muted-foreground mt-1">
              Nova venda
          </p>
        </div>

        <div className="relative">
          <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
          <Input
            type="text"
            placeholder="Buscar produto por nome, código ou código de barras..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 text-lg"
            autoFocus
          />
        </div>

        {searchQuery && (
          <Card className="bg-card border-border max-h-64 overflow-y-auto">
            <CardContent className="p-2">
              {filteredProducts.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">
                  Nenhum produto encontrado
                </p>
              ) : (
                <div className="space-y-1">
                  {filteredProducts.slice(0, 10).map((product) => (
                    <button
                      key={product.id}
                      onClick={() => addToCart(product)}
                      className="w-full p-3 text-left hover:bg-muted rounded-lg transition-colors flex justify-between items-center"
                    >
                      <div>
                        <div className="font-medium">{product.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {product.sku} {product.isByWeight && '(Por peso)'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-semibold text-primary">
                          {formatCurrency(product.retailPrice)}{product.isByWeight && '/kg'}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Estoque: {product.stock} {product.unit}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="w-[450px] flex flex-col bg-card border-border">
        <CardHeader className="border-b border-border">
          <CardTitle>Carrinho</CardTitle>
        </CardHeader>
        
        <CardContent className="flex-1 p-4 space-y-3 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Carrinho vazio
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="bg-background p-3 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <div className="font-medium">{item.product.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {item.weight 
                        ? `${item.weight} kg × ${formatCurrency(item.unitPrice)}/kg`
                        : `${formatCurrency(item.unitPrice)}`
                      }
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFromCart(item.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash size={18} />
                  </Button>
                </div>
                
                <div className="flex items-center justify-between">
                  {!item.weight && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      >
                        <Minus size={14} />
                      </Button>
                      <span className="font-mono font-semibold w-12 text-center">
                        {item.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus size={14} />
                      </Button>
                    </div>
                  )}
                  <div className="font-mono font-bold text-lg ml-auto">
                    {formatCurrency(item.subtotal)}
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>

        <div className="border-t border-border p-4 space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-mono">
                {formatCurrency(cart.reduce((sum, item) => sum + item.subtotal, 0))}
              </span>
            </div>
            
            <div className="flex justify-between items-center gap-3">
              <span className="text-sm text-muted-foreground">Desconto</span>
              <Input
                type="number"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                className="w-32 h-8 font-mono text-right"
                placeholder="0,00"
              />
            </div>

            <Separator />

            <div className="flex justify-between text-lg font-bold">
              <span>Total</span>
              <span className="font-mono text-2xl text-primary">
                {formatCurrency(calculateTotal())}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Forma de Pagamento</label>
            <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Dinheiro</SelectItem>
                <SelectItem value="debit">Débito</SelectItem>
                <SelectItem value="credit">Crédito</SelectItem>
                <SelectItem value="pix">PIX</SelectItem>
                <SelectItem value="account">Fiado / Conta</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setCart([]);
                setDiscount(0);
              }}
              disabled={cart.length === 0}
            >
              <X className="mr-2" size={18} />
              Cancelar
            </Button>
            <Button
              onClick={completeSaleAndPrint}
              disabled={cart.length === 0 || isPrintingReceipt}
              className="bg-secondary hover:bg-secondary/90 text-secondary-foreground"
            >
              <Printer className="mr-2" size={18} />
              {isPrintingReceipt ? 'Imprimindo...' : 'Finalizar e Imprimir'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
    </>
  );
}

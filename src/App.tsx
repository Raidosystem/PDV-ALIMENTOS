import { useState, useEffect } from 'react';
import { 
  ChartLine, 
  ShoppingCart, 
  Users, 
  Package, 
  Warehouse,
  ShoppingBag,
  CreditCard,
  Receipt,
  ChartBar,
  Gear,
  Plugs
} from '@phosphor-icons/react';
import Dashboard from './components/modules/Dashboard';
import POS from './components/modules/POS';
import Customers from './components/modules/Customers';
import Products from './components/modules/Products';
import Inventory from './components/modules/Inventory';
import Suppliers from './components/modules/Suppliers';
import CashRegisterModule from './components/modules/CashRegister';
import Financial from './components/modules/Financial';
import Reports from './components/modules/Reports';
import SettingsModule from './components/modules/Settings';
import BridgeLocal from './components/modules/BridgeLocal';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';

export type Module = 
  | 'dashboard'
  | 'pos'
  | 'customers'
  | 'products'
  | 'inventory'
  | 'suppliers'
  | 'register'
  | 'financial'
  | 'reports'
  | 'settings'
  | 'bridge';

export interface MenuItem {
  id: Module;
  label: string;
  icon: React.ElementType;
}

const menuItems: MenuItem[] = [
  { id: 'dashboard', label: 'Painel', icon: ChartLine },
  { id: 'pos', label: 'PDV', icon: ShoppingCart },
  { id: 'customers', label: 'Clientes', icon: Users },
  { id: 'products', label: 'Produtos', icon: Package },
  { id: 'inventory', label: 'Estoque', icon: Warehouse },
  { id: 'suppliers', label: 'Fornecedores', icon: ShoppingBag },
  { id: 'register', label: 'Caixa', icon: CreditCard },
  { id: 'financial', label: 'Financeiro', icon: Receipt },
  { id: 'reports', label: 'Relatórios', icon: ChartBar },
  { id: 'bridge', label: 'Bridge Local', icon: Plugs },
  { id: 'settings', label: 'Configurações', icon: Gear },
];

function App() {
  const [activeModule, setActiveModule] = useState<Module>('dashboard');

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        setActiveModule('pos');
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <Dashboard onNavigate={setActiveModule} />;
      case 'pos':
        return <POS />;
      case 'customers':
        return <Customers />;
      case 'products':
        return <Products />;
      case 'inventory':
        return <Inventory />;
      case 'suppliers':
        return <Suppliers />;
      case 'register':
        return <CashRegisterModule />;
      case 'financial':
        return <Financial />;
      case 'reports':
        return <Reports />;
      case 'bridge':
        return <BridgeLocal />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <Dashboard onNavigate={setActiveModule} />;
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <Sidebar 
        menuItems={menuItems}
        activeModule={activeModule}
        onNavigate={setActiveModule}
      />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Topbar onNavigate={setActiveModule} />
        <main className="flex-1 overflow-y-auto p-6">
          {renderModule()}
        </main>
      </div>
    </div>
  );
}

export default App;

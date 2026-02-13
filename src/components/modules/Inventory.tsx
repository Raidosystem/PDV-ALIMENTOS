import { useState } from 'react';
import { 
  ChartLine,
  Cube,
  ArrowsLeftRight,
  Warning,
  Plus,
  Wrench
} from '@phosphor-icons/react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import InventoryOverview from './inventory/InventoryOverview';
import BatchesView from './inventory/BatchesView';
import MovementsView from './inventory/MovementsView';
import AlertsView from './inventory/AlertsView';
import BatchEntryDialog from './inventory/BatchEntryDialog';
import StockAdjustmentDialog from './inventory/StockAdjustmentDialog';

export default function Inventory() {
  const [activeTab, setActiveTab] = useState('overview');
  const [showEntryDialog, setShowEntryDialog] = useState(false);
  const [showAdjustmentDialog, setShowAdjustmentDialog] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestão de Estoque</h1>
          <p className="text-muted-foreground mt-1">
            Controle completo com FEFO, lotes e alertas de vencimento
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowAdjustmentDialog(true)}
            className="flex items-center gap-2"
          >
            <Wrench size={20} />
            <span className="hidden sm:inline">Ajustar</span>
          </Button>
          <Button
            onClick={() => setShowEntryDialog(true)}
            className="bg-primary hover:bg-primary/90 flex items-center gap-2"
          >
            <Plus size={20} />
            <span className="hidden sm:inline">Nova Entrada</span>
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <ChartLine size={18} />
            <span className="hidden sm:inline">Visão Geral</span>
          </TabsTrigger>
          <TabsTrigger value="batches" className="flex items-center gap-2">
            <Cube size={18} />
            <span className="hidden sm:inline">Lotes</span>
          </TabsTrigger>
          <TabsTrigger value="movements" className="flex items-center gap-2">
            <ArrowsLeftRight size={18} />
            <span className="hidden sm:inline">Movimentações</span>
          </TabsTrigger>
          <TabsTrigger value="alerts" className="flex items-center gap-2">
            <Warning size={18} />
            <span className="hidden sm:inline">Alertas</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <InventoryOverview />
        </TabsContent>

        <TabsContent value="batches" className="space-y-6">
          <BatchesView />
        </TabsContent>

        <TabsContent value="movements" className="space-y-6">
          <MovementsView />
        </TabsContent>

        <TabsContent value="alerts" className="space-y-6">
          <AlertsView />
        </TabsContent>
      </Tabs>

      <BatchEntryDialog open={showEntryDialog} onOpenChange={setShowEntryDialog} />
      <StockAdjustmentDialog open={showAdjustmentDialog} onOpenChange={setShowAdjustmentDialog} />
    </div>
  );
}

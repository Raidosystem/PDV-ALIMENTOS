import { Gear, Printer, Scales, Barcode } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PrinterSettings from './settings/PrinterSettings';

export default function SettingsModule() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
        <p className="text-muted-foreground mt-1">
          Configurações do sistema e integrações
        </p>
      </div>

      <Tabs defaultValue="printer" className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full max-w-2xl">
          <TabsTrigger value="printer" className="flex items-center gap-2">
            <Printer size={18} />
            Impressora
          </TabsTrigger>
          <TabsTrigger value="scale" className="flex items-center gap-2">
            <Scales size={18} />
            Balança
          </TabsTrigger>
          <TabsTrigger value="barcode" className="flex items-center gap-2">
            <Barcode size={18} />
            Leitor
          </TabsTrigger>
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Gear size={18} />
            Geral
          </TabsTrigger>
        </TabsList>

        <TabsContent value="printer">
          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <PrinterSettings />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scale">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scales size={24} />
                Configuração de Balança
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center py-12">
              <Scales size={64} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                Configurações de balança (porta serial, protocolo, estabilização)
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="barcode">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Barcode size={24} />
                Configuração de Leitor de Código de Barras
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center py-12">
              <Barcode size={64} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                Configurações de leitor de código de barras e atalhos
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="general">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gear size={24} />
                Configurações Gerais
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center py-12">
              <Gear size={64} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                Configurações de loja, usuários e permissões
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

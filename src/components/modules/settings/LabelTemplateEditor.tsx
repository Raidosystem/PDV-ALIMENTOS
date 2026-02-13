import { useState } from 'react';
import { ArrowLeft, Eye } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { LabelTemplate, LabelField } from '@/types';
import LabelPreview from './LabelPreview';

interface LabelTemplateEditorProps {
  template: LabelTemplate;
  isNew: boolean;
  onSave: (template: LabelTemplate) => void;
  onCancel: () => void;
}

export default function LabelTemplateEditor({
  template,
  isNew,
  onSave,
  onCancel,
}: LabelTemplateEditorProps) {
  const [editedTemplate, setEditedTemplate] = useState<LabelTemplate>(template);
  const [showPreview, setShowPreview] = useState(false);

  const handleFieldChange = <K extends keyof LabelTemplate>(
    key: K,
    value: LabelTemplate[K]
  ) => {
    setEditedTemplate(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleFieldToggle = (field: LabelField) => {
    setEditedTemplate(prev => {
      const fields = prev.fields.includes(field)
        ? prev.fields.filter(f => f !== field)
        : [...prev.fields, field];
      return { ...prev, fields };
    });
  };

  const handleSave = () => {
    onSave(editedTemplate);
  };

  const availableFields: { id: LabelField; label: string; description: string }[] = [
    { id: 'productName', label: 'Nome do Produto', description: 'Nome completo do produto' },
    { id: 'weight', label: 'Peso', description: 'Peso do produto (kg/g)' },
    { id: 'pricePerKg', label: 'Preço por Kg', description: 'Valor unitário por quilograma' },
    { id: 'total', label: 'Valor Total', description: 'Preço total calculado' },
    { id: 'sku', label: 'SKU', description: 'Código SKU do produto' },
    { id: 'barcode', label: 'Código de Barras', description: 'Código de barras EAN-13' },
    { id: 'qrcode', label: 'QR Code', description: 'QR Code com informações do produto' },
    { id: 'batchNumber', label: 'Número do Lote', description: 'Identificação do lote/batch' },
    { id: 'expirationDate', label: 'Data de Validade', description: 'Data de vencimento' },
    { id: 'receivedDate', label: 'Data de Recebimento', description: 'Data de entrada no estoque' },
    { id: 'location', label: 'Localização', description: 'Local de armazenamento' },
    { id: 'category', label: 'Categoria', description: 'Categoria do produto' },
    { id: 'companyName', label: 'Nome da Empresa', description: 'Nome do estabelecimento' },
    { id: 'origin', label: 'Origem', description: 'Origem/procedência do produto' },
    { id: 'nutritionalInfo', label: 'Informações Nutricionais', description: 'Dados nutricionais básicos' },
    { id: 'instructions', label: 'Instruções', description: 'Instruções de uso/conservação' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <ArrowLeft size={18} />
          </Button>
          <div>
            <h3 className="text-lg font-semibold">
              {isNew ? 'Novo Modelo de Etiqueta' : 'Editar Modelo'}
            </h3>
            <p className="text-sm text-muted-foreground">
              Configure os campos e o layout da etiqueta
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowPreview(!showPreview)} className="gap-2">
            <Eye size={18} />
            {showPreview ? 'Ocultar' : 'Visualizar'}
          </Button>
          <Button onClick={handleSave}>Salvar Modelo</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
              <CardDescription>
                Configure nome e descrição do modelo
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome do Modelo</Label>
                <Input
                  id="name"
                  value={editedTemplate.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  placeholder="Ex: Etiqueta Pescados"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Input
                  id="description"
                  value={editedTemplate.description || ''}
                  onChange={(e) => handleFieldChange('description', e.target.value)}
                  placeholder="Descrição opcional do modelo"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="productType">Tipo de Produto</Label>
                <Input
                  id="productType"
                  value={editedTemplate.productType || ''}
                  onChange={(e) => handleFieldChange('productType', e.target.value)}
                  placeholder="Ex: Pescados, Carnes, Frutas"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Configurações de Layout</CardTitle>
              <CardDescription>
                Defina o tamanho e estilo da etiqueta
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="paperWidth">Largura do Papel</Label>
                <Select
                  value={editedTemplate.paperWidth.toString()}
                  onValueChange={(value) => handleFieldChange('paperWidth', parseInt(value) as 58 | 80)}
                >
                  <SelectTrigger id="paperWidth">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="58">58mm</SelectItem>
                    <SelectItem value="80">80mm</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="layout">Estilo de Layout</Label>
                <Select
                  value={editedTemplate.layout}
                  onValueChange={(value) => handleFieldChange('layout', value as 'compact' | 'standard' | 'detailed')}
                >
                  <SelectTrigger id="layout">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compact">Compacto - Mínimo de informações</SelectItem>
                    <SelectItem value="standard">Padrão - Informações balanceadas</SelectItem>
                    <SelectItem value="detailed">Detalhado - Máximo de informações</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fontSize">Tamanho da Fonte</Label>
                <Select
                  value={editedTemplate.fontSize}
                  onValueChange={(value) => handleFieldChange('fontSize', value as 'small' | 'medium' | 'large')}
                >
                  <SelectTrigger id="fontSize">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Pequeno</SelectItem>
                    <SelectItem value="medium">Médio</SelectItem>
                    <SelectItem value="large">Grande</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="barcodeType">Tipo de Código</Label>
                <Select
                  value={editedTemplate.barcodeType}
                  onValueChange={(value) => handleFieldChange('barcodeType', value as 'ean13' | 'qrcode' | 'none')}
                >
                  <SelectTrigger id="barcodeType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    <SelectItem value="ean13">Código de Barras EAN-13</SelectItem>
                    <SelectItem value="qrcode">QR Code</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <Label htmlFor="includeBorder">Incluir Borda</Label>
                <Switch
                  id="includeBorder"
                  checked={editedTemplate.includeBorder}
                  onCheckedChange={(checked) => handleFieldChange('includeBorder', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="includeDateTime">Incluir Data/Hora</Label>
                <Switch
                  id="includeDateTime"
                  checked={editedTemplate.includeDateTime}
                  onCheckedChange={(checked) => handleFieldChange('includeDateTime', checked)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Textos Personalizados</CardTitle>
              <CardDescription>
                Adicione cabeçalho e rodapé personalizados
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="headerText">Texto do Cabeçalho</Label>
                <Input
                  id="headerText"
                  value={editedTemplate.headerText || ''}
                  onChange={(e) => handleFieldChange('headerText', e.target.value)}
                  placeholder="Ex: Pescados Frescos - Qualidade Garantida"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="footerText">Texto do Rodapé</Label>
                <Input
                  id="footerText"
                  value={editedTemplate.footerText || ''}
                  onChange={(e) => handleFieldChange('footerText', e.target.value)}
                  placeholder="Ex: Manter refrigerado"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="customText">Texto Adicional</Label>
                <Textarea
                  id="customText"
                  value={editedTemplate.customText || ''}
                  onChange={(e) => handleFieldChange('customText', e.target.value)}
                  placeholder="Texto adicional para incluir na etiqueta"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Campos da Etiqueta</CardTitle>
              <CardDescription>
                Selecione os campos que devem aparecer na etiqueta
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-4">
                <div className="space-y-3">
                  {availableFields.map((field) => (
                    <div key={field.id} className="flex items-start space-x-3">
                      <Checkbox
                        id={field.id}
                        checked={editedTemplate.fields.includes(field.id)}
                        onCheckedChange={() => handleFieldToggle(field.id)}
                      />
                      <div className="flex-1">
                        <Label
                          htmlFor={field.id}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {field.label}
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          {field.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {showPreview && (
            <Card>
              <CardHeader>
                <CardTitle>Pré-visualização</CardTitle>
                <CardDescription>
                  Visualização da etiqueta com dados de exemplo
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LabelPreview template={editedTemplate} />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useKV } from '@github/spark/hooks';
import { Plus, Trash, Copy, Tag, Check, Pencil, Download } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import type { LabelTemplate } from '@/types';
import LabelTemplateEditor from './LabelTemplateEditor';
import { defaultLabelTemplates } from '@/lib/default-templates';

export default function LabelTemplates() {
  const [templates, setTemplates] = useKV<LabelTemplate[]>('label-templates', []);
  const [editingTemplate, setEditingTemplate] = useState<LabelTemplate | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = () => {
    const newTemplate: LabelTemplate = {
      id: `template-${Date.now()}`,
      name: 'Novo Modelo',
      productType: '',
      paperWidth: 80,
      fields: ['productName', 'weight', 'pricePerKg', 'total'],
      fontSize: 'medium',
      includeBorder: false,
      includeDateTime: true,
      barcodeType: 'none',
      layout: 'standard',
      isDefault: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setEditingTemplate(newTemplate);
    setIsCreating(true);
  };

  const handleEdit = (template: LabelTemplate) => {
    setEditingTemplate(template);
    setIsCreating(false);
  };

  const handleSave = (template: LabelTemplate) => {
    setTemplates((current = []) => {
      if (isCreating) {
        return [...current, { ...template, createdAt: new Date(), updatedAt: new Date() }];
      } else {
        return current.map(t => 
          t.id === template.id 
            ? { ...template, updatedAt: new Date() } 
            : t
        );
      }
    });
    setEditingTemplate(null);
    setIsCreating(false);
    toast.success(isCreating ? 'Modelo criado com sucesso' : 'Modelo atualizado com sucesso');
  };

  const handleDelete = (id: string) => {
    setTemplates((current = []) => current.filter(t => t.id !== id));
    toast.success('Modelo removido');
  };

  const handleDuplicate = (template: LabelTemplate) => {
    const duplicate: LabelTemplate = {
      ...template,
      id: `template-${Date.now()}`,
      name: `${template.name} (Cópia)`,
      isDefault: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setTemplates((current = []) => [...current, duplicate]);
    toast.success('Modelo duplicado');
  };

  const handleSetDefault = (id: string) => {
    setTemplates((current = []) => 
      current.map(t => ({
        ...t,
        isDefault: t.id === id,
      }))
    );
    toast.success('Modelo padrão definido');
  };

  const handleLoadDefaults = () => {
    setTemplates((current = []) => {
      const newTemplates = defaultLabelTemplates.filter(
        defaultTemplate => !current.some(t => t.id === defaultTemplate.id)
      );
      return [...current, ...newTemplates];
    });
    toast.success(`${defaultLabelTemplates.length} modelos padrão adicionados`);
  };

  if (editingTemplate) {
    return (
      <LabelTemplateEditor
        template={editingTemplate}
        isNew={isCreating}
        onSave={handleSave}
        onCancel={() => {
          setEditingTemplate(null);
          setIsCreating(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Modelos de Etiquetas</h3>
          <p className="text-sm text-muted-foreground">
            Configure modelos personalizados para diferentes tipos de produtos
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleLoadDefaults} className="gap-2">
            <Download size={18} />
            Carregar Padrões
          </Button>
          <Button onClick={handleCreate} className="gap-2">
            <Plus size={18} />
            Novo Modelo
          </Button>
        </div>
      </div>

      {templates && templates.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Tag size={64} className="text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum modelo configurado</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">
              Crie modelos de etiquetas personalizados para diferentes tipos de produtos
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleLoadDefaults} className="gap-2">
                <Download size={18} />
                Carregar Modelos Padrão
              </Button>
              <Button onClick={handleCreate} className="gap-2">
                <Plus size={18} />
                Criar Novo Modelo
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {templates?.map((template) => (
          <Card key={template.id} className="relative">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {template.name}
                    {template.isDefault && (
                      <Badge variant="secondary" className="gap-1">
                        <Check size={12} />
                        Padrão
                      </Badge>
                    )}
                  </CardTitle>
                  {template.description && (
                    <CardDescription className="mt-1">
                      {template.description}
                    </CardDescription>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Tipo:</span>
                  <p className="font-medium">
                    {template.productType || 'Genérico'}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Papel:</span>
                  <p className="font-medium">{template.paperWidth}mm</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Layout:</span>
                  <p className="font-medium capitalize">{template.layout}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Campos:</span>
                  <p className="font-medium">{template.fields.length}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {template.fields.slice(0, 4).map((field) => (
                  <Badge key={field} variant="outline" className="text-xs">
                    {fieldLabels[field] || field}
                  </Badge>
                ))}
                {template.fields.length > 4 && (
                  <Badge variant="outline" className="text-xs">
                    +{template.fields.length - 4}
                  </Badge>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEdit(template)}
                  className="flex-1 gap-1"
                >
                  <Pencil size={14} />
                  Editar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDuplicate(template)}
                >
                  <Copy size={14} />
                </Button>
                {!template.isDefault && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSetDefault(template.id)}
                    >
                      <Check size={14} />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(template.id)}
                      className="text-destructive"
                    >
                      <Trash size={14} />
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

const fieldLabels: Record<string, string> = {
  productName: 'Nome',
  weight: 'Peso',
  pricePerKg: 'Preço/Kg',
  total: 'Total',
  barcode: 'Código',
  qrcode: 'QR Code',
  batchNumber: 'Lote',
  expirationDate: 'Validade',
  receivedDate: 'Recebimento',
  location: 'Local',
  sku: 'SKU',
  category: 'Categoria',
  companyName: 'Empresa',
  companyLogo: 'Logo',
  nutritionalInfo: 'Info Nutricional',
  origin: 'Origem',
  instructions: 'Instruções',
};

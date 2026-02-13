import type { LabelTemplate } from '@/types';

interface LabelPreviewProps {
  template: LabelTemplate;
}

export default function LabelPreview({ template }: LabelPreviewProps) {
  const sampleData = {
    productName: 'Filé de Tilápia',
    weight: 1.245,
    pricePerKg: 32.90,
    total: 40.96,
    sku: 'PESC-001',
    barcode: '789012345678',
    batchNumber: 'L240115-001',
    expirationDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    receivedDate: new Date(),
    location: 'Freezer 1',
    category: 'Pescados',
    origin: 'Fazenda Santa Cruz - SP',
    companyName: 'Mercado Bom Preço',
  };

  const fontSizeClasses = {
    small: 'text-xs',
    medium: 'text-sm',
    large: 'text-base',
  };

  const widthClass = template.paperWidth === 58 ? 'w-[232px]' : 'w-[320px]';

  return (
    <div className={`${widthClass} mx-auto bg-white text-black p-4 rounded-lg border-2 border-border font-mono ${fontSizeClasses[template.fontSize]}`}>
      {template.includeBorder && (
        <div className="border-2 border-dashed border-gray-400 p-3">
          {renderContent()}
        </div>
      )}
      {!template.includeBorder && renderContent()}
    </div>
  );

  function renderContent() {
    return (
      <div className="space-y-2">
        {template.headerText && (
          <div className="text-center font-bold border-b border-gray-300 pb-2 mb-3">
            {template.headerText}
          </div>
        )}

        {template.fields.includes('companyName') && (
          <div className="text-center font-bold text-lg mb-2">
            {sampleData.companyName}
          </div>
        )}

        {template.fields.includes('productName') && (
          <div className="font-bold text-center text-lg">
            {sampleData.productName}
          </div>
        )}

        {template.fields.includes('category') && (
          <div className="text-center text-gray-600 text-xs">
            Categoria: {sampleData.category}
          </div>
        )}

        {template.fields.includes('sku') && (
          <div className="text-xs text-gray-600">
            SKU: {sampleData.sku}
          </div>
        )}

        {(template.fields.includes('weight') || template.fields.includes('pricePerKg') || template.fields.includes('total')) && (
          <div className="border-t border-b border-gray-300 py-2 my-2">
            {template.fields.includes('weight') && (
              <div className="flex justify-between">
                <span>Peso:</span>
                <span className="font-bold">{sampleData.weight.toFixed(3)} kg</span>
              </div>
            )}
            {template.fields.includes('pricePerKg') && (
              <div className="flex justify-between">
                <span>Preço/kg:</span>
                <span className="font-bold">R$ {sampleData.pricePerKg.toFixed(2)}</span>
              </div>
            )}
            {template.fields.includes('total') && (
              <div className="flex justify-between text-lg font-bold mt-1">
                <span>TOTAL:</span>
                <span>R$ {sampleData.total.toFixed(2)}</span>
              </div>
            )}
          </div>
        )}

        {template.fields.includes('batchNumber') && (
          <div className="text-xs">
            Lote: <span className="font-bold">{sampleData.batchNumber}</span>
          </div>
        )}

        {template.fields.includes('expirationDate') && (
          <div className="text-xs">
            Validade: <span className="font-bold">{sampleData.expirationDate.toLocaleDateString('pt-BR')}</span>
          </div>
        )}

        {template.fields.includes('receivedDate') && (
          <div className="text-xs text-gray-600">
            Recebido: {sampleData.receivedDate.toLocaleDateString('pt-BR')}
          </div>
        )}

        {template.fields.includes('location') && (
          <div className="text-xs text-gray-600">
            Local: {sampleData.location}
          </div>
        )}

        {template.fields.includes('origin') && (
          <div className="text-xs text-gray-600 border-t border-gray-200 pt-2 mt-2">
            Origem: {sampleData.origin}
          </div>
        )}

        {template.fields.includes('nutritionalInfo') && (
          <div className="text-xs text-gray-600 border-t border-gray-200 pt-2">
            Info. Nutricional: Consulte embalagem
          </div>
        )}

        {template.fields.includes('instructions') && (
          <div className="text-xs text-gray-600 border-t border-gray-200 pt-2">
            Manter refrigerado entre 0°C e 4°C
          </div>
        )}

        {template.customText && (
          <div className="text-xs text-gray-600 border-t border-gray-200 pt-2 mt-2">
            {template.customText}
          </div>
        )}

        {template.barcodeType === 'ean13' && template.fields.includes('barcode') && (
          <div className="flex flex-col items-center mt-3">
            <div className="flex gap-[1px] h-12">
              {[1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1].map((bar, i) => (
                <div
                  key={i}
                  className={`w-[2px] ${bar ? 'bg-black' : 'bg-transparent'}`}
                />
              ))}
            </div>
            <div className="text-xs mt-1">{sampleData.barcode}</div>
          </div>
        )}

        {template.barcodeType === 'qrcode' && template.fields.includes('qrcode') && (
          <div className="flex flex-col items-center mt-3">
            <div className="w-20 h-20 bg-black/10 flex items-center justify-center text-xs">
              QR Code
            </div>
            <div className="text-xs mt-1">Escaneie para detalhes</div>
          </div>
        )}

        {template.includeDateTime && (
          <div className="text-center text-xs text-gray-500 border-t border-gray-200 pt-2 mt-3">
            {new Date().toLocaleString('pt-BR')}
          </div>
        )}

        {template.footerText && (
          <div className="text-center text-xs text-gray-600 border-t border-gray-300 pt-2 mt-2">
            {template.footerText}
          </div>
        )}
      </div>
    );
  }
}

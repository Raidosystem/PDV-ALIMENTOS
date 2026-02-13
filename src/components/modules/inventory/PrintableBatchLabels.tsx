import { forwardRef, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Product, ProductBatch } from '@/types';
import { formatDate, getExpirationStatus } from '@/lib/inventory';

interface PrintableBatchLabelsProps {
  batches: ProductBatch[];
  products: Product[];
}

interface LabelData {
  batch: ProductBatch;
  product: Product | undefined;
  qrCodeUrl: string;
}

const PrintableBatchLabels = forwardRef<HTMLDivElement, PrintableBatchLabelsProps>(
  ({ batches, products }, ref) => {
    const [labelsData, setLabelsData] = useState<LabelData[]>([]);

    useEffect(() => {
      const generateQRCodes = async () => {
        const data: LabelData[] = await Promise.all(
          batches.map(async (batch) => {
            const product = products.find((p) => p.id === batch.productId);
            
            const qrData = JSON.stringify({
              batch: batch.batchNumber,
              product: product?.name || 'Unknown',
              sku: product?.sku || '',
              exp: batch.expirationDate ? formatDate(batch.expirationDate) : null,
              qty: batch.quantity,
              unit: product?.unit || 'UN',
              received: formatDate(batch.receivedDate),
            });

            const qrCodeUrl = await QRCode.toDataURL(qrData, {
              width: 200,
              margin: 1,
              color: {
                dark: '#000000',
                light: '#FFFFFF',
              },
            });

            return {
              batch,
              product,
              qrCodeUrl,
            };
          })
        );

        setLabelsData(data);
      };

      if (batches.length > 0) {
        generateQRCodes();
      }
    }, [batches, products]);

    const getStatusColor = (expirationDate?: Date) => {
      if (!expirationDate) return '#6B7280';
      const status = getExpirationStatus(expirationDate);
      
      switch (status.status) {
        case 'expired':
        case 'critical':
          return '#EF4444';
        case 'warning':
          return '#F59E0B';
        default:
          return '#22C55E';
      }
    };

    return (
      <div ref={ref} className="print-labels-container">
        <style>{`
          @media print {
            @page {
              size: 100mm 60mm;
              margin: 0;
            }
            
            body {
              margin: 0;
              padding: 0;
            }
            
            .print-labels-container {
              display: block;
              page-break-after: always;
            }
            
            .label-item {
              width: 100mm;
              height: 60mm;
              page-break-after: always;
              page-break-inside: avoid;
              display: flex;
              flex-direction: column;
              padding: 8mm;
              box-sizing: border-box;
              font-family: 'JetBrains Mono', monospace;
            }
            
            .label-item:last-child {
              page-break-after: auto;
            }
          }
          
          .label-item {
            width: 100mm;
            height: 60mm;
            border: 2px dashed #ccc;
            display: flex;
            flex-direction: column;
            padding: 8mm;
            box-sizing: border-box;
            background: white;
            color: black;
            font-family: 'JetBrains Mono', monospace;
            page-break-after: always;
            page-break-inside: avoid;
          }
          
          .label-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 6px;
            border-bottom: 2px solid #000;
            padding-bottom: 4px;
          }
          
          .label-title {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          
          .label-batch {
            font-size: 8px;
            font-weight: 600;
            background: #000;
            color: #fff;
            padding: 2px 6px;
            border-radius: 3px;
          }
          
          .label-content {
            display: flex;
            gap: 8px;
            flex: 1;
          }
          
          .label-info {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
          
          .product-name {
            font-size: 14px;
            font-weight: 700;
            line-height: 1.2;
            margin-bottom: 8px;
            max-height: 34px;
            overflow: hidden;
          }
          
          .info-row {
            display: flex;
            flex-direction: column;
            margin-bottom: 4px;
          }
          
          .info-label {
            font-size: 7px;
            text-transform: uppercase;
            color: #666;
            font-weight: 600;
            letter-spacing: 0.3px;
          }
          
          .info-value {
            font-size: 11px;
            font-weight: 600;
            margin-top: 1px;
          }
          
          .expiration-highlight {
            display: inline-block;
            padding: 3px 6px;
            border-radius: 3px;
            font-weight: 700;
            margin-top: 2px;
          }
          
          .qr-section {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
          }
          
          .qr-code {
            width: 80px;
            height: 80px;
            border: 2px solid #000;
            border-radius: 4px;
            padding: 2px;
          }
          
          .qr-label {
            font-size: 6px;
            text-align: center;
            margin-top: 3px;
            font-weight: 600;
            text-transform: uppercase;
          }
          
          .label-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 6px;
            padding-top: 4px;
            border-top: 1px solid #ccc;
            font-size: 7px;
            color: #666;
          }
        `}</style>

        {labelsData.map(({ batch, product, qrCodeUrl }) => {
          const statusColor = getStatusColor(batch.expirationDate);
          const status = getExpirationStatus(batch.expirationDate);
          
          return (
            <div key={batch.id} className="label-item">
              <div className="label-header">
                <div className="label-title">Etiqueta de Lote</div>
                <div className="label-batch">{batch.batchNumber}</div>
              </div>

              <div className="label-content">
                <div className="label-info">
                  <div className="product-name">{product?.name || 'Produto Desconhecido'}</div>

                  <div>
                    <div className="info-row">
                      <span className="info-label">SKU</span>
                      <span className="info-value">{product?.sku || '-'}</span>
                    </div>

                    <div className="info-row">
                      <span className="info-label">Quantidade</span>
                      <span className="info-value">
                        {batch.quantity} {product?.unit || 'UN'}
                      </span>
                    </div>

                    {batch.location && (
                      <div className="info-row">
                        <span className="info-label">Localização</span>
                        <span className="info-value">{batch.location}</span>
                      </div>
                    )}

                    <div className="info-row">
                      <span className="info-label">Recebimento</span>
                      <span className="info-value">{formatDate(batch.receivedDate)}</span>
                    </div>

                    {batch.expirationDate && (
                      <div className="info-row">
                        <span className="info-label">Validade</span>
                        <div
                          className="expiration-highlight"
                          style={{
                            backgroundColor: statusColor,
                            color: '#fff',
                          }}
                        >
                          {formatDate(batch.expirationDate)}
                          {status.daysRemaining !== null && status.daysRemaining >= 0 && (
                            <span style={{ marginLeft: '4px', fontSize: '9px' }}>
                              ({status.label})
                            </span>
                          )}
                          {status.status === 'expired' && (
                            <span style={{ marginLeft: '4px', fontSize: '9px', fontWeight: 'bold' }}>
                              ⚠ VENCIDO
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="qr-section">
                  <img src={qrCodeUrl} alt="QR Code" className="qr-code" />
                  <div className="qr-label">Escaneie para detalhes</div>
                </div>
              </div>

              <div className="label-footer">
                <span>PDV Pro - Sistema de Gestão</span>
                <span>{new Date().toLocaleDateString('pt-BR')}</span>
              </div>
            </div>
          );
        })}
      </div>
    );
  }
);

PrintableBatchLabels.displayName = 'PrintableBatchLabels';

export default PrintableBatchLabels;

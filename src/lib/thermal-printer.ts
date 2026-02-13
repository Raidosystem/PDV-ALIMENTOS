import { readKVValue, writeKVValue } from '@/lib/kv-storage';

export interface ThermalPrinterConfig {
  type: 'usb' | 'network' | 'serial';
  printerName?: string;
  ipAddress?: string;
  port?: number;
  encoding?: string;
  paperWidth?: 58 | 80;
}

export interface WeightLabel {
  productName: string;
  weight: number;
  pricePerKg: number;
  total: number;
  barcode?: string;
  batchNumber?: string;
  expirationDate?: Date;
  unit: string;
  sku?: string;
  location?: string;
}

export interface BatchLabel {
  batchNumber: string;
  productName: string;
  sku: string;
  quantity: number;
  unit: string;
  receivedDate: Date;
  expirationDate?: Date;
  location?: string;
  qrData: string;
}

export class ThermalPrinterService {
  private config: ThermalPrinterConfig;
  private encoder: TextEncoder;

  constructor(config: ThermalPrinterConfig) {
    this.config = config;
    this.encoder = new TextEncoder();
  }

  private readonly ESC = '\x1B';
  private readonly GS = '\x1D';
  private readonly LF = '\n';

  private cmd = {
    INIT: `${this.ESC}@`,
    ALIGN_LEFT: `${this.ESC}a0`,
    ALIGN_CENTER: `${this.ESC}a1`,
    ALIGN_RIGHT: `${this.ESC}a2`,
    FONT_A: `${this.ESC}M0`,
    FONT_B: `${this.ESC}M1`,
    BOLD_ON: `${this.ESC}E1`,
    BOLD_OFF: `${this.ESC}E0`,
    UNDERLINE_ON: `${this.ESC}-1`,
    UNDERLINE_OFF: `${this.ESC}-0`,
    DOUBLE_HEIGHT_ON: `${this.GS}!1`,
    DOUBLE_WIDTH_ON: `${this.GS}!16`,
    DOUBLE_SIZE_ON: `${this.GS}!17`,
    SIZE_NORMAL: `${this.GS}!0`,
    CUT: `${this.GS}V1`,
    FEED: (lines: number) => `${this.ESC}d${String.fromCharCode(lines)}`,
    QR_MODEL: `${this.GS}(k\x04\x001\x41\x32\x00`,
    QR_SIZE: (size: number) => `${this.GS}(k\x03\x001\x43${String.fromCharCode(size)}`,
    QR_ERROR_CORRECTION: `${this.GS}(k\x03\x001\x45\x30`,
    QR_STORE: (data: string) => {
      const len = data.length + 3;
      return `${this.GS}(k${String.fromCharCode(len % 256, Math.floor(len / 256))}\x001\x50\x30${data}`;
    },
    QR_PRINT: `${this.GS}(k\x03\x001\x51\x30`,
    BARCODE_WIDTH: (width: number) => `${this.GS}w${String.fromCharCode(width)}`,
    BARCODE_HEIGHT: (height: number) => `${this.GS}h${String.fromCharCode(height)}`,
    BARCODE_TEXT_BELOW: `${this.GS}H2`,
    BARCODE_EAN13: (code: string) => `${this.GS}k\x43\x0C${code}`,
    LINE: (char: string = '-', width: number = 32) => char.repeat(width),
  };

  private buildCommand(...parts: string[]): string {
    return parts.join('');
  }

  async checkSupport(): Promise<{ supported: boolean; method?: string; error?: string }> {
    if ('serial' in navigator) {
      return { supported: true, method: 'Web Serial API' };
    }

    if ('usb' in navigator) {
      return { supported: true, method: 'WebUSB API' };
    }

    return { 
      supported: false, 
      error: 'Navegador não suporta comunicação direta com impressora. Use o Bridge Local ou impressão do navegador.' 
    };
  }

  async connectSerial(): Promise<any | null> {
    if (!('serial' in navigator)) {
      throw new Error('Web Serial API não suportada');
    }

    try {
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 9600 });
      return port;
    } catch (error) {
      console.error('Erro ao conectar serial:', error);
      return null;
    }
  }

  async printWeightLabel(label: WeightLabel, template?: any): Promise<void> {
    const command = template 
      ? this.buildWeightLabelFromTemplate(label, template)
      : this.buildWeightLabelCommand(label);
    await this.sendToPrinter(command);
  }

  private buildWeightLabelFromTemplate(label: WeightLabel, template: any): string {
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    const parts: string[] = [this.cmd.INIT];

    if (template.includeBorder) {
      parts.push(this.cmd.LINE('=', 32), this.LF);
    }

    if (template.headerText) {
      parts.push(
        this.cmd.ALIGN_CENTER,
        this.cmd.BOLD_ON,
        template.headerText,
        this.LF,
        this.cmd.BOLD_OFF,
        this.cmd.LINE('-', 32),
        this.LF
      );
    }

    parts.push(this.cmd.ALIGN_CENTER);

    if (template.fields.includes('companyName') && template.customText) {
      parts.push(
        this.cmd.BOLD_ON,
        this.cmd.DOUBLE_HEIGHT_ON,
        template.customText.split('\n')[0] || 'Empresa',
        this.LF,
        this.cmd.SIZE_NORMAL,
        this.cmd.BOLD_OFF,
        this.LF
      );
    }

    if (template.fields.includes('productName')) {
      const fontSize = template.fontSize === 'large' ? this.cmd.DOUBLE_HEIGHT_ON : 
                      template.fontSize === 'small' ? this.cmd.FONT_B : '';
      parts.push(
        this.cmd.BOLD_ON,
        fontSize,
        label.productName.substring(0, 32),
        this.LF,
        this.cmd.SIZE_NORMAL,
        this.cmd.BOLD_OFF,
        this.LF
      );
    }

    parts.push(this.cmd.ALIGN_LEFT);

    if (template.fields.includes('sku') && label.sku) {
      parts.push(
        this.cmd.FONT_B,
        `SKU: ${label.sku}`,
        this.LF,
        this.cmd.FONT_A
      );
    }

    if (template.layout !== 'compact') {
      parts.push(this.cmd.LINE('-', 32), this.LF);
    }

    if (template.fields.includes('weight')) {
      const bold = template.layout === 'detailed' ? this.cmd.BOLD_ON : '';
      parts.push(
        bold,
        `Peso:      ${label.weight.toFixed(3)} ${label.unit}`,
        this.LF,
        this.cmd.BOLD_OFF
      );
    }

    if (template.fields.includes('pricePerKg')) {
      parts.push(
        `Preco/KG:  R$ ${label.pricePerKg.toFixed(2)}`,
        this.LF
      );
    }

    if (template.fields.includes('total')) {
      parts.push(
        this.LF,
        this.cmd.BOLD_ON,
        this.cmd.DOUBLE_SIZE_ON,
        `TOTAL: R$ ${label.total.toFixed(2)}`,
        this.LF,
        this.cmd.SIZE_NORMAL,
        this.cmd.BOLD_OFF
      );
    }

    if (template.layout !== 'compact') {
      parts.push(this.cmd.LINE('-', 32), this.LF);
    }

    if (template.fields.includes('batchNumber') && label.batchNumber) {
      parts.push(
        `Lote: ${label.batchNumber}`,
        this.LF
      );
    }

    if (template.fields.includes('expirationDate') && label.expirationDate) {
      const expStr = label.expirationDate.toLocaleDateString('pt-BR');
      parts.push(
        this.cmd.BOLD_ON,
        `Validade: ${expStr}`,
        this.LF,
        this.cmd.BOLD_OFF
      );
    }

    if (template.fields.includes('receivedDate')) {
      parts.push(
        this.cmd.FONT_B,
        `Recebido: ${dateStr}`,
        this.LF,
        this.cmd.FONT_A
      );
    }

    if (template.fields.includes('location') && label.location) {
      parts.push(
        this.cmd.FONT_B,
        `Local: ${label.location}`,
        this.LF,
        this.cmd.FONT_A
      );
    }

    if (template.fields.includes('origin') && template.customText) {
      const lines = template.customText.split('\n');
      if (lines.length > 1) {
        parts.push(
          this.cmd.FONT_B,
          `Origem: ${lines[1]}`,
          this.LF,
          this.cmd.FONT_A
        );
      }
    }

    if (template.fields.includes('instructions') && template.footerText) {
      parts.push(
        this.LF,
        this.cmd.FONT_B,
        template.footerText,
        this.LF,
        this.cmd.FONT_A
      );
    }

    if (template.barcodeType === 'ean13' && template.fields.includes('barcode') && label.barcode) {
      if (label.barcode.length === 12) {
        const ean13 = label.barcode + this.calculateEAN13CheckDigit(label.barcode);
        parts.push(
          this.LF,
          this.cmd.ALIGN_CENTER,
          this.cmd.BARCODE_HEIGHT(60),
          this.cmd.BARCODE_WIDTH(2),
          this.cmd.BARCODE_TEXT_BELOW,
          this.cmd.BARCODE_EAN13(ean13),
          this.LF
        );
      }
    }

    if (template.barcodeType === 'qrcode' && template.fields.includes('qrcode')) {
      const qrData = JSON.stringify({
        product: label.productName,
        weight: label.weight,
        price: label.pricePerKg,
        total: label.total,
        sku: label.sku,
        batch: label.batchNumber,
        exp: label.expirationDate?.toISOString(),
      });
      parts.push(
        this.LF,
        this.cmd.ALIGN_CENTER,
        this.cmd.QR_MODEL,
        this.cmd.QR_SIZE(6),
        this.cmd.QR_ERROR_CORRECTION,
        this.cmd.QR_STORE(qrData),
        this.cmd.QR_PRINT,
        this.LF
      );
    }

    if (template.includeDateTime) {
      parts.push(
        this.LF,
        this.cmd.FONT_B,
        this.cmd.ALIGN_CENTER,
        `${dateStr} ${timeStr}`,
        this.LF,
        this.cmd.FONT_A
      );
    }

    if (template.footerText && !template.fields.includes('instructions')) {
      parts.push(
        this.LF,
        this.cmd.ALIGN_CENTER,
        this.cmd.FONT_B,
        template.footerText,
        this.LF,
        this.cmd.FONT_A
      );
    }

    if (template.includeBorder) {
      parts.push(this.cmd.LINE('=', 32), this.LF);
    }

    parts.push(
      this.cmd.FEED(3),
      this.cmd.CUT
    );

    return this.buildCommand(...parts);
  }

  private buildWeightLabelCommand(label: WeightLabel): string {
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    
    const parts: string[] = [
      this.cmd.INIT,
      this.cmd.ALIGN_CENTER,
      this.cmd.BOLD_ON,
      this.cmd.DOUBLE_SIZE_ON,
      label.productName.substring(0, 16),
      this.LF,
      this.cmd.SIZE_NORMAL,
      this.cmd.BOLD_OFF,
      this.LF,
      this.cmd.ALIGN_LEFT,
    ];

    if (label.sku) {
      parts.push(
        this.cmd.FONT_B,
        `SKU: ${label.sku}`,
        this.LF
      );
    }

    parts.push(
      this.cmd.FONT_A,
      this.cmd.LINE('-', 32),
      this.LF,
      this.cmd.BOLD_ON,
      this.cmd.DOUBLE_HEIGHT_ON,
      `Peso:      ${label.weight.toFixed(3)} ${label.unit}`,
      this.LF,
      this.cmd.SIZE_NORMAL,
      this.cmd.BOLD_OFF,
      this.LF,
      `Preco/KG:  R$ ${label.pricePerKg.toFixed(2)}`,
      this.LF,
      this.LF,
      this.cmd.BOLD_ON,
      this.cmd.DOUBLE_SIZE_ON,
      `TOTAL: R$ ${label.total.toFixed(2)}`,
      this.LF,
      this.cmd.SIZE_NORMAL,
      this.cmd.BOLD_OFF,
      this.cmd.LINE('-', 32),
      this.LF
    );

    if (label.batchNumber) {
      parts.push(
        `Lote: ${label.batchNumber}`,
        this.LF
      );
    }

    if (label.expirationDate) {
      const expStr = label.expirationDate.toLocaleDateString('pt-BR');
      parts.push(
        this.cmd.BOLD_ON,
        `Validade: ${expStr}`,
        this.LF,
        this.cmd.BOLD_OFF
      );
    }

    if (label.location) {
      parts.push(
        this.cmd.FONT_B,
        `Local: ${label.location}`,
        this.LF,
        this.cmd.FONT_A
      );
    }

    parts.push(
      this.LF,
      this.cmd.FONT_B,
      this.cmd.ALIGN_CENTER,
      `${dateStr} ${timeStr}`,
      this.LF,
      this.cmd.FONT_A
    );

    if (label.barcode && label.barcode.length === 12) {
      const ean13 = label.barcode + this.calculateEAN13CheckDigit(label.barcode);
      parts.push(
        this.LF,
        this.cmd.ALIGN_CENTER,
        this.cmd.BARCODE_HEIGHT(60),
        this.cmd.BARCODE_WIDTH(2),
        this.cmd.BARCODE_TEXT_BELOW,
        this.cmd.BARCODE_EAN13(ean13),
        this.LF
      );
    }

    parts.push(
      this.cmd.FEED(3),
      this.cmd.CUT
    );

    return this.buildCommand(...parts);
  }

  async printBatchLabel(label: BatchLabel): Promise<void> {
    const command = this.buildBatchLabelCommand(label);
    await this.sendToPrinter(command);
  }

  private buildBatchLabelCommand(label: BatchLabel): string {
    const receivedStr = label.receivedDate.toLocaleDateString('pt-BR');
    const expStr = label.expirationDate ? label.expirationDate.toLocaleDateString('pt-BR') : 'N/A';
    
    const parts: string[] = [
      this.cmd.INIT,
      this.cmd.ALIGN_CENTER,
      this.cmd.BOLD_ON,
      'ETIQUETA DE LOTE',
      this.LF,
      this.cmd.BOLD_OFF,
      this.LF,
      this.cmd.DOUBLE_HEIGHT_ON,
      label.batchNumber,
      this.LF,
      this.cmd.SIZE_NORMAL,
      this.cmd.LINE('-', 32),
      this.LF,
      this.LF,
      this.cmd.ALIGN_LEFT,
      this.cmd.BOLD_ON,
      label.productName.substring(0, 32),
      this.LF,
      this.cmd.BOLD_OFF,
      this.cmd.FONT_B,
      `SKU: ${label.sku}`,
      this.LF,
      this.cmd.FONT_A,
      this.LF,
      `Quantidade: ${label.quantity} ${label.unit}`,
      this.LF,
      `Recebimento: ${receivedStr}`,
      this.LF
    ];

    if (label.expirationDate) {
      parts.push(
        this.cmd.BOLD_ON,
        `Validade: ${expStr}`,
        this.LF,
        this.cmd.BOLD_OFF
      );
    }

    if (label.location) {
      parts.push(
        `Local: ${label.location}`,
        this.LF
      );
    }

    parts.push(
      this.LF,
      this.cmd.ALIGN_CENTER,
      this.cmd.QR_MODEL,
      this.cmd.QR_SIZE(6),
      this.cmd.QR_ERROR_CORRECTION,
      this.cmd.QR_STORE(label.qrData),
      this.cmd.QR_PRINT,
      this.LF,
      this.LF,
      this.cmd.FONT_B,
      'Escaneie para detalhes',
      this.LF,
      this.cmd.FONT_A,
      this.cmd.FEED(2),
      this.cmd.ALIGN_CENTER,
      this.cmd.FONT_B,
      'PDV Pro - Sistema de Gestao',
      this.LF,
      new Date().toLocaleDateString('pt-BR'),
      this.LF,
      this.cmd.FONT_A,
      this.cmd.FEED(3),
      this.cmd.CUT
    );

    return this.buildCommand(...parts);
  }

  async printReceipt(sale: any): Promise<void> {
    const command = this.buildReceiptCommand(sale);
    await this.sendToPrinter(command);
  }

  private buildReceiptCommand(sale: any): string {
    const parts: string[] = [
      this.cmd.INIT,
      this.cmd.ALIGN_CENTER,
      this.cmd.BOLD_ON,
      this.cmd.DOUBLE_HEIGHT_ON,
      'PDV PRO',
      this.LF,
      this.cmd.SIZE_NORMAL,
      this.cmd.BOLD_OFF,
      'Sistema de Ponto de Venda',
      this.LF,
      this.LF,
      this.cmd.LINE('=', 32),
      this.LF,
      this.cmd.BOLD_ON,
      `VENDA #${sale.saleNumber}`,
      this.LF,
      this.cmd.BOLD_OFF,
      new Date(sale.createdAt).toLocaleString('pt-BR'),
      this.LF,
      this.cmd.LINE('=', 32),
      this.LF,
      this.LF,
      this.cmd.ALIGN_LEFT
    ];

    sale.items.forEach((item: any) => {
      const itemName = item.product.name.substring(0, 20);
      const qty = item.weight ? `${item.weight.toFixed(3)}kg` : `${item.quantity}un`;
      const price = item.subtotal.toFixed(2);
      
      parts.push(
        itemName,
        this.LF,
        `  ${qty} x R$ ${item.unitPrice.toFixed(2)}`,
        this.cmd.ALIGN_RIGHT,
        `R$ ${price}`,
        this.LF,
        this.cmd.ALIGN_LEFT
      );
    });

    parts.push(
      this.LF,
      this.cmd.LINE('-', 32),
      this.LF,
      this.cmd.BOLD_ON,
      this.cmd.DOUBLE_HEIGHT_ON,
      this.cmd.ALIGN_RIGHT,
      `TOTAL: R$ ${sale.total.toFixed(2)}`,
      this.LF,
      this.cmd.SIZE_NORMAL,
      this.cmd.BOLD_OFF,
      this.cmd.ALIGN_LEFT,
      this.cmd.LINE('-', 32),
      this.LF
    );

    sale.payments.forEach((payment: any) => {
      const methodLabels: Record<string, string> = {
        cash: 'Dinheiro',
        debit: 'Debito',
        credit: 'Credito',
        pix: 'PIX',
        account: 'Conta'
      };
      
      parts.push(
        `${methodLabels[payment.method]}: R$ ${payment.amount.toFixed(2)}`,
        this.LF
      );
    });

    parts.push(
      this.LF,
      this.cmd.ALIGN_CENTER,
      this.cmd.FONT_B,
      'Obrigado pela preferencia!',
      this.LF,
      this.cmd.FONT_A,
      this.cmd.FEED(3),
      this.cmd.CUT
    );

    return this.buildCommand(...parts);
  }

  private async sendToPrinter(command: string): Promise<void> {
    const config = await this.loadConfig();
    
    if (!config) {
      throw new Error('Configuração da impressora não encontrada');
    }

    if (config.type === 'serial') {
      await this.sendViaSerial(command);
    } else if (config.type === 'network') {
      await this.sendViaNetwork(command, config);
    } else if (config.type === 'usb') {
      await this.sendViaUSB(command);
    } else {
      throw new Error('Método de impressão não configurado. Configure a impressora nas Configurações.');
    }
  }

  private async sendViaSerial(command: string): Promise<void> {
    if (!('serial' in navigator)) {
      throw new Error('Web Serial API não disponível. Use Chrome/Edge ou Bridge Local.');
    }

    try {
      const port = await this.connectSerial();
      if (!port) {
        throw new Error('Falha ao conectar com a impressora');
      }

      const writer = port.writable?.getWriter();
      if (!writer) {
        throw new Error('Não foi possível obter writer da porta serial');
      }

      await writer.write(this.encoder.encode(command));
      writer.releaseLock();
      await port.close();
    } catch (error: any) {
      throw new Error(`Erro ao imprimir via serial: ${error.message}`);
    }
  }

  private async sendViaNetwork(command: string, config: ThermalPrinterConfig): Promise<void> {
    if (!config.ipAddress || !config.port) {
      throw new Error('Endereço IP e porta não configurados');
    }

    try {
      const response = await fetch(`http://${config.ipAddress}:${config.port}/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: command,
      });

      if (!response.ok) {
        throw new Error(`Erro HTTP: ${response.status}`);
      }
    } catch (error: any) {
      throw new Error(`Erro ao imprimir via rede: ${error.message}. Verifique se o Bridge Local está rodando.`);
    }
  }

  private async sendViaUSB(command: string): Promise<void> {
    if (!('usb' in navigator)) {
      throw new Error('WebUSB API não disponível');
    }

    try {
      const device = await (navigator as any).usb.requestDevice({
        filters: [{ classCode: 7 }]
      });

      await device.open();
      await device.selectConfiguration(1);
      await device.claimInterface(0);

      const data = this.encoder.encode(command);
      await device.transferOut(1, data);

      await device.close();
    } catch (error: any) {
      throw new Error(`Erro ao imprimir via USB: ${error.message}`);
    }
  }

  async testPrint(): Promise<void> {
    const command = this.buildCommand(
      this.cmd.INIT,
      this.cmd.ALIGN_CENTER,
      this.cmd.BOLD_ON,
      this.cmd.DOUBLE_SIZE_ON,
      'TESTE',
      this.LF,
      this.cmd.SIZE_NORMAL,
      this.cmd.BOLD_OFF,
      this.LF,
      'Impressora configurada com sucesso!',
      this.LF,
      this.LF,
      this.cmd.FONT_B,
      new Date().toLocaleString('pt-BR'),
      this.LF,
      this.cmd.FONT_A,
      this.cmd.FEED(3),
      this.cmd.CUT
    );

    await this.sendToPrinter(command);
  }

  private calculateEAN13CheckDigit(code: string): string {
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(code[i]);
      sum += i % 2 === 0 ? digit : digit * 3;
    }
    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit.toString();
  }

  private async loadConfig(): Promise<ThermalPrinterConfig | null> {
    try {
      const config = readKVValue<ThermalPrinterConfig | null>('thermal-printer-config', null);
      return config || null;
    } catch {
      return null;
    }
  }

  async saveConfig(config: ThermalPrinterConfig): Promise<void> {
    writeKVValue('thermal-printer-config', config);
    this.config = config;
  }
}

export const thermalPrinter = new ThermalPrinterService({
  type: 'network',
  paperWidth: 80,
});

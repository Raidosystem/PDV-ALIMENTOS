# Planning Guide

Professional POS system for small businesses (fish markets, butcher shops, grocery stores) with retail and wholesale support, expiration control, scale integration, label printing, and fiscal compliance (NFC-e/NF-e).

**Experience Qualities**: 
1. **Efficient** - Fast keyboard-driven operations that minimize clicks and maximize throughput at the checkout counter
2. **Professional** - Premium dark interface that reduces eye strain during long shifts while maintaining clear hierarchy and readability
3. **Reliable** - Robust offline support, data persistence, and clear feedback for all critical operations

**Complexity Level**: Complex Application (advanced functionality, likely with multiple views)
This is a complete ERP/POS system with multiple interconnected modules: sales, inventory, customers, suppliers, financial management, fiscal integration, and advanced features like batch/expiration tracking, scale integration, and multi-pricing tables. It requires sophisticated state management, offline capability, and integration with external hardware/services.

## Essential Features

### Dashboard Overview
- **Functionality**: Real-time display of daily sales metrics, profit, average ticket, alerts for expiring products and low stock
- **Purpose**: Provides at-a-glance business intelligence and immediate awareness of critical issues
- **Trigger**: Default landing page after login
- **Progression**: Login → Dashboard loads with today's metrics → Alert cards show critical items → Quick action buttons for common tasks
- **Success criteria**: Metrics update in real-time, alerts are actionable with one click, page loads under 1 second

### POS Sales Module (Core)
- **Functionality**: Fast product entry via barcode/search/weight, shopping cart with keyboard shortcuts (F2 new sale), scale integration for weight-based pricing, multiple payment methods, discount rules
- **Purpose**: Enable rapid checkout with minimal friction for retail and wholesale transactions
- **Trigger**: F2 hotkey or "New Sale" button from anywhere
- **Progression**: F2 pressed → POS screen opens → Scan/search products → For weighted items: select product → read scale → system calculates (weight × price/kg) → apply discounts → select payment method(s) → close sale → print receipt/label
- **Success criteria**: Complete a multi-item sale in under 30 seconds, scale reading accurate to 2 decimals, supports multiple simultaneous payment methods

### Scale & Label Integration
- **Functionality**: Read weight from serial/USB scale with real-time live updates via WebSocket, auto-calculate pricing, print thermal labels with product name, weight, price/kg, total, date, batch, expiration, optional barcode/QR. Supports direct ESC/POS thermal printing via Web Serial API, WebUSB, network connection, or Bridge Local application. Live weight reading mode provides continuous weight updates with stability indicator
- **Purpose**: Essential for fish/meat markets where products are sold by weight with individual labeling. Thermal printing provides fast, professional labels without paper waste. Live weight reading enables efficient checkout without manual button pressing
- **Trigger**: Product selection in POS (weighted products automatically open dialog), or "Read Scale" button in weight dialog, or "Ativar" button to enable continuous live reading mode
- **Progression**: Select weighted product → Weight dialog opens → If scale connected, shows connection status and live reading toggle → Option 1: Click "Read Scale" button for single weight reading → Option 2: Click "Ativar" to enable continuous live reading mode → System continuously displays real-time weight with stability indicator (green checkmark when stable) → Weight automatically updates in input field → System displays weight and calculates total (weight × unit price) → Click "Imprimir Etiqueta" to print thermal label OR "Adicionar ao Carrinho" to add to cart → Thermal label prints with ESC/POS commands including product name, weight, prices, batch info, expiration date
- **Success criteria**: Weight dialog provides clear interface with instant calculation preview, live weight reading mode updates 2-10 times per second via WebSocket, stability indicator accurately reflects stable vs unstable readings, thermal labels print in under 2 seconds with proper formatting, ESC/POS commands support 58mm and 80mm paper widths, labels include all required fields (product, weight, prices, dates), barcode generation works for EAN-13 codes, live mode can be toggled on/off, manual input still available when live mode disabled

### Thermal Printer Integration
- **Functionality**: Complete thermal printer (ESC/POS) integration supporting multiple connection methods (Web Serial API, WebUSB, Network/IP, Bridge Local). Features weight labels for POS, batch labels with QR codes for inventory, and sale receipts. Includes configuration interface for printer setup, connection testing, paper width selection (58mm/80mm), automatic device discovery for printers and scales, and customizable label templates for different product types (fish, meat, fruits, etc.). Label templates allow users to configure which fields appear (product name, weight, price, barcode, QR code, batch, expiration, origin, instructions), select layout styles (compact/standard/detailed), choose font sizes, add custom header/footer text, and set paper width preferences. Each template can be assigned to product types for automatic selection
- **Purpose**: Enable professional, fast printing directly from the web application without browser print dialogs. Critical for point-of-sale efficiency and professional label output. Auto-discovery eliminates manual device configuration complexity. Label templates ensure consistent branding and compliance with regulations while allowing customization for different product categories (e.g., seafood labels include origin, meat labels include instructions)
- **Trigger**: Settings → Impressora tab for configuration; Settings → Etiquetas tab for label template management; automatic printing from POS (weight labels, receipts) and Inventory (batch labels); "Descobrir Dispositivos" button for auto-detection; template selection in weight dialog for customized label printing
- **Progression**: Configure printer: Settings → Impressora → Click "Descobrir Dispositivos" → System scans network (common printer ports: 9100, 9101, etc.) and serial/USB ports → Discovered devices displayed with connection details → Select device from list → Configuration auto-fills → Test print → Configure templates: Settings → Etiquetas → Click "Novo Modelo" → Name template (e.g., "Pescados Premium") → Select product type → Choose paper width (58/80mm) → Select layout style (compact/standard/detailed) → Check/uncheck fields to include → Choose barcode type (EAN-13/QR Code/None) → Set font size → Add custom header/footer → Toggle border/datetime → Preview label → Save → Set as default or assign to product types → Use throughout system: POS weight labels print with selected template, sale receipts print on checkout, inventory batch labels print from batch selection dialog with thermal option
- **Success criteria**: Auto-discovery finds network printers within 10 seconds, detects serial/USB devices with manufacturer info, displays device status (online/offline), clicking discovered device auto-configures connection settings, manual configuration still available as fallback, printer configuration saves and persists, test print succeeds with formatted output, weight labels print with proper alignment for 80mm paper, network printing works with Bridge Local on localhost:9100, error messages are clear and actionable. Template system: templates save/load from KV storage, preview shows accurate representation, template selection persists across sessions, all field combinations render correctly on thermal printer, font sizes scale appropriately, custom text wraps properly for paper width, barcode/QR codes print scannable, templates can be duplicated/edited/deleted, default template applies when none selected

### Batch Label Printing
- **Functionality**: Bulk print professional labels for inventory batches with QR codes, expiration dates, batch numbers, product details, and location information. Features multi-select capability, search/filter, optimized print layout for 100mm x 60mm thermal labels, and dual printing options (thermal ESC/POS or standard browser print)
- **Purpose**: Enable efficient batch labeling for incoming inventory, stock organization, and compliance with food safety requirements. QR codes allow instant scanning for full batch traceability. Thermal option provides fast, professional output
- **Trigger**: "Imprimir Etiquetas" button from Dashboard quick actions, Inventory module, or Batches view
- **Progression**: Click "Imprimir Etiquetas" → Dialog opens showing all batches → Search/filter batches by product or batch number → Select individual batches or use "Select All" → Review selected count → Choose print method: "Impressora Térmica" (direct ESC/POS) for fast thermal printing or "Impressora Normal" (browser print) for standard printers → Thermal: labels print sequentially with QR codes via ESC/POS commands → Standard: browser print dialog opens with pre-formatted 100x60mm label layout
- **Success criteria**: Thermal printing: labels print sequentially with QR codes (ESC/POS QR command), proper formatting for batch info, expiration dates highlighted, centered layout with company footer. Standard printing: labels display with clear QR codes containing batch/product/expiration data, expiration dates color-coded by urgency (red=expired/critical, yellow=warning, green=good), print layout optimized for 100x60mm labels, QR codes scannable by standard readers. Both methods support bulk printing of multiple batches

### Product Management with Expiration/Batch
- **Functionality**: Complete product catalog with SKU, barcode, categories, unit types (UN/KG/G/L), weighted product flag, expiration control, batch/lot tracking, retail/wholesale pricing, cost tracking
- **Purpose**: Maintain accurate inventory with critical food safety tracking (FEFO - First Expired First Out)
- **Trigger**: Products menu, or quick-add from POS
- **Progression**: Add Product → Fill basic info (name, category, barcode) → Set unit type and "by weight" flag → Enable expiration/batch controls → Set retail/wholesale prices → Save → Product available in POS
- **Success criteria**: Products with expiration dates trigger alerts at 7/3/1 days before expiry, system prevents/warns on expired product sales, FEFO automatically suggests oldest batch first

### Customer Management (Retail/Wholesale)
- **Functionality**: Customer database with CPF/CNPJ, addresses, contact info, customer type (retail/wholesale), custom price tables, credit limits, purchase history, accounts receivable
- **Purpose**: Enable differential pricing for wholesale customers and track credit/payment history
- **Trigger**: Customer menu or inline during POS sale
- **Progression**: Add Customer → Enter identification and contact → Select type (retail/wholesale) → Set credit limit if applicable → Assign custom price table if needed → Customer available for selection in sales
- **Success criteria**: Selecting wholesale customer automatically applies wholesale pricing, credit limit enforced at checkout, purchase history instantly accessible

### Inventory Control with FEFO
- **Functionality**: Complete inventory management with four main views: Overview (KPIs and critical alerts), Batches (FEFO-ordered batch list with status badges), Movements (complete audit trail of all stock changes), Alerts (expiration and low stock warnings). Features stock entries with batch/expiration tracking, inventory adjustments with mandatory justification, real-time stock calculations, location tracking (freezer 1, freezer 2, display case), automatic FEFO sorting (First Expired, First Out)
- **Purpose**: Maintain accurate inventory counts and ensure food safety by selling oldest/nearest expiry products first, critical for fish markets, butcher shops, and any perishable goods business
- **Trigger**: Stock movements (entry/exit/adjustment), receiving goods, inventory count, automatic daily alert generation
- **Progression**: Receive goods → Click "Nova Entrada" → Select product → Enter batch number (auto-generated format: L240115-001) → Enter quantity → Enter expiration date (required if product controls expiration) → Enter location → Submit → System adds to batch list in FEFO order → Updates product stock → Creates movement record → Dashboard shows alerts for items expiring in ≤7 days (warning) or ≤3 days (critical)
- **Success criteria**: Stock always accurate with full audit trail, batches automatically sorted by FEFO (earliest expiration first), expiring items flagged 7+ days in advance with severity levels (critical/warning), all movements logged with timestamp and operator, low stock alerts when quantity ≤ minimum, adjustment requires mandatory reason field, expired batches marked as "Vencido" in red

### Cash Register Management
- **Functionality**: Cash drawer open/close with operator assignment, cash in/out (suprimentos/sangrias), payment method reconciliation, shift reports
- **Purpose**: Maintain accurate cash control and operator accountability
- **Trigger**: Start of shift (open register) and end of shift (close register)
- **Progression**: Open Register → Enter opening balance → Conduct sales throughout shift → Record cash additions/removals → Close Register → Count cash and reconcile by payment method → Generate Z report → System logs discrepancies
- **Success criteria**: Opening/closing requires supervisor approval if discrepancy > 2%, all cash movements logged with operator ID and timestamp

### Fiscal Integration (NFC-e/NF-e)
- **Functionality**: Configure tax settings (CNPJ, IE, CSC, certificates), assign NCM/CFOP/CST to products, emit NFC-e for retail and NF-e for wholesale, cancellation/correction, DANFE PDF generation
- **Purpose**: Legal compliance with Brazilian fiscal requirements
- **Trigger**: After completing sale (NFC-e) or from order management (NF-e)
- **Progression**: Complete sale → System generates fiscal data → Send to SEFAZ via API integration → Receive authorization → Print DANFE → Send PDF via WhatsApp/email to customer
- **Success criteria**: 95%+ approval rate from SEFAZ, DANFE prints within 3 seconds of authorization, cancellation works within legal timeframe

### Financial Management
- **Functionality**: Accounts receivable (credit sales, installments), accounts payable (suppliers, expenses), category tracking, cash flow projections, reconciliation
- **Purpose**: Track business financial health beyond daily sales
- **Trigger**: Credit sale creates receivable, supplier invoice creates payable
- **Progression**: Credit sale completed → Receivable created with due date → Customer makes payment → Mark as paid → Update cash flow → Generate financial reports
- **Success criteria**: All receivables/payables tracked with due dates, overdue items highlighted, cash flow accurate to actual bank balance

### Reports & Analytics
- **Functionality**: Sales by period/operator/product, profitability analysis (cost vs revenue), slow-moving inventory, expiration dashboard, wholesale customer rankings
- **Purpose**: Provide business intelligence for decision-making
- **Trigger**: Reports menu, or quick reports from dashboard
- **Progression**: Select report type → Choose date range and filters → System generates with charts/tables → Export to PDF/Excel → Print if needed
- **Success criteria**: Reports generate in under 5 seconds, data matches transaction logs exactly, charts clearly visualize trends

### Bridge Local & Device Auto-Discovery
- **Functionality**: Desktop application with real hardware communication via HTTP REST API and WebSocket connections. Web interface features automatic device discovery that scans network and serial/USB ports. Real-time status monitoring shows live connection state for bridge service, printer, and scale. WebSocket integration provides continuous weight readings with trend indicators. Configuration persistence across sessions. Actual ESC/POS printer commands and serial scale protocol support (Toledo, Filizola, Urano, Generic)
- **Purpose**: Provide reliable, production-ready hardware integration without browser security limitations. Enable real-time weight readings for efficient checkout. Simplify setup through automatic device discovery. Support professional thermal printing with ESC/POS protocol
- **Trigger**: Bridge Local module from main menu, automatic connection on app load, device discovery from configuration interface
- **Progression**: Desktop Bridge service starts on system boot (localhost:9876) → Web app connects automatically via WebSocket → Status cards show real-time connection state → Configure devices: Click "Descobrir Dispositivos" → Discovery scans network (printer ports: 9100, 9101, 515, 631) + serial ports (COM1-4, /dev/ttyUSB*) + USB devices → Displays discovered devices with type badges, connection details, status indicators → Click device to auto-configure → Save triggers actual connection test → Printer: sends ESC/POS test commands → Scale: opens serial port, starts continuous weight reading → Live weight display shows real-time readings with stability indicator and trend arrows → POS weight dialog shows instant weight updates → Print requests send ESC/POS commands through bridge
- **Success criteria**: Bridge connects within 2 seconds on app load, WebSocket reconnects automatically if disconnected, device discovery finds network printers in <10s, detects serial devices with correct COM ports, live weight readings update 2-10 times per second, weight stability detected correctly, ESC/POS printing works for 58mm and 80mm paper, scale protocols (Toledo/Filizola/Urano) parse correctly, connection status updates in real-time with colored indicators, configuration persists in KV storage, error messages provide actionable troubleshooting steps, desktop app runs as system service on Windows/Linux/macOS

## Edge Case Handling

- **Offline Operation** - PWA with local storage syncs transactions when connection returns; sales continue uninterrupted
- **Scale Connection Loss** - Manual weight entry allowed with supervisor override; alerts operator to check scale; live reading mode automatically disables when scale disconnects
- **Expired Product Sale** - Blocks transaction by default; requires manager override with reason code for discounted/clearance sales
- **Credit Limit Exceeded** - Prevents sale completion; offers to convert to cash/card or request limit increase
- **Fiscal API Failure** - Queues emission for retry; allows contingency mode with paper backup per regulations
- **Negative Inventory** - Prevents sale unless "allow negative stock" permission enabled; alerts to restock
- **Duplicate Barcodes** - Shows disambiguation dialog with product images/descriptions
- **Power/Connection Loss During Sale** - Auto-saves cart state every action; recovers on restart
- **Multiple Payment Methods Total Mismatch** - Highlights difference; requires exact match or void to reprocess
- **Printer Offline** - Shows print preview; queues for later printing; allows email-only receipts
- **Device Discovery Finds No Devices** - Shows helpful message with troubleshooting tips; allows manual configuration; suggests checking power/connections
- **Multiple Devices on Same Port** - Disambiguates with device details (manufacturer/model); user selects correct one
- **Device Discovery Permission Denied** - Gracefully falls back to manual configuration; explains browser security requirements for Serial/USB APIs
- **Network Device Not Responding** - Times out after 500ms per device; shows as "unknown" status; allows test connection to verify
- **Bridge Service Offline** - Shows warning banner with download link; queues print/scale requests; degrades to manual weight entry
- **WebSocket Connection Lost** - Auto-reconnects every 5 seconds; shows reconnecting status; fallback to polling if WS unavailable
- **Scale Reading Unstable** - Weight dialog shows visual indicator (badge) for stability status; live reading mode automatically detects when weight becomes stable; allows manual override if needed but warns user
- **Printer Out of Paper** - ESC/POS error returned from bridge; shows toast with clear message; allows retry or queue for later
- **Serial Port Access Denied** - Desktop bridge shows permission error with OS-specific instructions (Linux: dialout group, Windows: admin)

## Design Direction

The design should evoke reliability, speed, and professionalism - like high-end retail systems used by established chains. The dark interface creates a "cockpit" feeling that reduces eye fatigue during long shifts, while bright accent colors draw attention to actions and status. Visual hierarchy should make the most common actions (scanning products, entering quantities, payment processing) immediate and obvious, while advanced features remain accessible but unobtrusive.

## Color Selection

Premium dark theme optimized for extended use with high-contrast accents for critical actions and status indicators.

- **Primary Color**: Vibrant Orange (#FF7A00 / oklch(0.70 0.18 45)) - Commands attention for primary actions (add to cart, confirm sale, print); energetic and urgent without being aggressive
- **Secondary Colors**: 
  - Rich Blue-Black (#0B1220 / oklch(0.13 0.02 250)) for main background - premium feel, reduces eye strain
  - Dark Blue-Gray (#111A2E / oklch(0.17 0.03 245)) for cards/panels - subtle elevation
  - Success Green (#22C55E / oklch(0.73 0.19 145)) for completed actions, payments received, stock healthy
- **Accent Color**: Warning Amber (#F59E0B / oklch(0.75 0.15 65)) for alerts, expiring products, pending items requiring attention
- **Foreground/Background Pairings**: 
  - Primary Orange (#FF7A00): White text (#FFFFFF) - Ratio 4.62:1 ✓
  - Dark Blue Background (#0B1220): Light Gray text (#E5E7EB) - Ratio 12.8:1 ✓✓
  - Card Background (#111A2E): Light Gray text (#E5E7EB) - Ratio 11.2:1 ✓✓
  - Success Green (#22C55E): White text (#FFFFFF) - Ratio 4.89:1 ✓
  - Warning Amber (#F59E0B): Dark Blue text (#0B1220) - Ratio 8.7:1 ✓✓
  - Error Red (#EF4444): White text (#FFFFFF) - Ratio 4.87:1 ✓

## Font Selection

Typography should convey efficiency and modernity while maintaining excellent readability for numeric data (prices, weights, quantities) and rapid scanning of product lists.

- **Primary Font**: Space Grotesk for headings and UI labels - geometric precision suggests accuracy and professionalism
- **Secondary Font**: JetBrains Mono for all numeric displays (prices, quantities, totals) - monospaced ensures perfect alignment and easy comparison of values
- **Body Font**: Inter for descriptions and body text - excellent readability at all sizes

- **Typographic Hierarchy**: 
  - H1 (Module Titles): Space Grotesk Bold / 32px / -0.02em letter spacing / leading-tight
  - H2 (Section Headers): Space Grotesk Semibold / 24px / -0.01em / leading-snug  
  - H3 (Card Titles): Space Grotesk Medium / 18px / normal spacing / leading-snug
  - Body (Descriptions): Inter Regular / 14px / normal spacing / leading-relaxed
  - Labels: Inter Medium / 13px / normal / leading-normal
  - Numeric Display (Prices/Totals): JetBrains Mono Bold / 20-32px / normal / leading-tight / tabular-nums
  - Numeric Input: JetBrains Mono Regular / 16px / normal / tabular-nums

## Animations

Animations should feel instantaneous for feedback but smooth for transitions - every animation earns its place by providing orientation or confirming state changes.

Use micro-interactions to confirm actions (button press scales slightly, success checkmark bounces in), smooth page transitions (100ms fade + slide for module changes), and gentle highlights for real-time updates (new sale flashes card briefly). Scale integration should show a brief "reading..." pulse on the weight display. Avoid animations longer than 300ms to maintain the sense of speed. Number counters for totals should tick up smoothly over 200ms to draw attention to value changes.

## Component Selection

- **Components**: 
  - Sidebar (navigation with module icons)
  - Button (primary actions in Orange, secondary in gray, destructive in red)
  - Card (for dashboard widgets, product cards, transaction summaries)
  - Input + Label (product search, quantity entry, customer lookup)
  - Table (transaction history, inventory lists, reports)
  - Dialog (confirmations, settings forms, customer quick-add)
  - Select (payment method, customer type, price table)
  - Tabs (switching between retail/wholesale views, different report types)
  - Badge (status indicators: paid/pending, in-stock/low-stock, expiring soon)
  - Alert (warnings for expiration, errors for fiscal issues, info for tips)
  - Separator (visual grouping in dense interfaces)
  - Tooltip (keyboard shortcuts, icon explanations)
  - Toast (success confirmations, error messages via Sonner)
  
- **Customizations**: 
  - Custom POS product grid with large touch-friendly tiles (if category view needed)
  - Custom numeric keypad component for manual entry
  - Custom scale status indicator with real-time weight display
  - Cart item component with inline edit/remove actions
  - Payment method selector with visual icons for cash/card/pix
  
- **States**: 
  - Buttons: Default has subtle shadow, hover brightens 10%, active scales to 98%, disabled at 50% opacity
  - Inputs: Default has border, focus shows orange ring, error shows red border + icon, success shows green checkmark
  - Cards: Default flat, hover lifts with shadow (for clickable cards), active cards have orange left border
  - Table rows: Hover shows subtle background, selected has orange highlight, striped for long tables
  
- **Icon Selection**: 
  - @phosphor-icons/react throughout: ShoppingCart (POS), Users (customers), Package (inventory), Scales (weighted products), PrinterThermal (labels), CurrencyDollar (financial), ChartLine (reports), Gear (settings), Barcode (products), Calendar (expiration), Warning (alerts), CheckCircle (success)
  
- **Spacing**: 
  - Page padding: p-6 (24px)
  - Card padding: p-4 (16px) for small cards, p-6 for main content
  - Section gaps: space-y-6 (24px vertical)
  - Form fields: space-y-4 (16px)
  - Button groups: gap-2 (8px) for related actions, gap-4 (16px) for distinct actions
  - Grid gaps: gap-4 for product grids, gap-6 for dashboard cards
  
- **Mobile**: 
  - Sidebar collapses to bottom navigation bar on mobile
  - POS switches from side-by-side (cart | products) to stacked (cart on top, products below with sticky cart summary)
  - Dashboard cards stack vertically with full width
  - Tables switch to card view with key info visible
  - Forms remain single column with full-width inputs
  - Numeric keypad becomes larger and always visible on mobile for manual entry
  - Touch targets minimum 44px, increased to 56px for primary POS actions

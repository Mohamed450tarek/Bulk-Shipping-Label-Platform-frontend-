  #  ShipLabels - Bulk Shipping Label Platform (Frontend)

A modern React-based frontend for creating and managing bulk shipping labels. Built with TypeScript, Vite, Tailwind CSS, and Zustand for state management.
 

Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [Pages & Components](#-pages--components)
- [State Management](#-state-management)
- [API Integration](#-api-integration)
- [CSV Format Support](#-csv-format-support)
- [Shipping Rules](#-shipping-rules)

---

Features

Core Features
-  CSV Upload - Bulk upload shipping data with multiple format support
-  Address Validation - Automatic validation of recipient addresses
-  Shipping Selection - Choose Ground or Priority shipping per package
-  Label Purchase - Purchase and download shipping labels
-  Order History - View and manage past orders
-  Saved Addresses - Save and reuse ship-from addresses

UI/UX Features
-  Modern, clean design with Tailwind CSS
-  Fully responsive (mobile, tablet, desktop)
-  Fast navigation with React Router
-  Real-time updates with Zustand
-  Smooth animations with Framer Motion

---

Tech Stack

| Technology | Purpose |
|------------|---------|
| React 18 | UI Framework |
| TypeScript | Type Safety |
| Vite | Build Tool |
| Tailwind CSS | Styling |
| Zustand | State Management |
| React Router | Navigation |
| Axios | HTTP Client |
| Framer Motion | Animations |
| Radix UI | Accessible Components |
| Lucide Icons | Icons |
| Zod | Form Validation |
| React Hook Form | Form Handling |

---

Project Structure

```
src/
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx       # Main layout wrapper
│   │   ├── AppHeader.tsx       # Top navigation header
│   │   └── AppSidebar.tsx      # Side navigation
│   ├── wizard/
│   │   ├── WizardContainer.tsx # Step wizard container
│   │   ├── StepIndicator.tsx   # Progress indicator
│   │   ├── EditRowModal.tsx    # Edit shipment row modal
│   │   └── steps/
│   │       ├── UploadStep.tsx    # Step 1: CSV Upload
│   │       ├── ReviewStep.tsx    # Step 2: Review Data
│   │       ├── ShippingStep.tsx  # Step 3: Select Shipping
│   │       └── PurchaseStep.tsx  # Step 4: Purchase Labels
│   └── ui/                     # Reusable UI components
├── pages/
│   ├── Index.tsx               # Home/Landing page
│   ├── CreateLabels.tsx        # Label creation wizard
│   ├── OrderHistory.tsx        # Order history page
│   ├── SavedAddresses.tsx      # Saved addresses management
│   └── NotFound.tsx            # 404 page
├── store/
│   ├── shippingStore.ts        # Shipping wizard state
│   ├── orderHistoryStore.ts    # Order history state
│   └── savedAddressesStore.ts  # Saved addresses state
├── lib/
│   ├── api.ts                  # API client & endpoints
│   └── utils.ts                # Utility functions
├── types/
│   └── shipping.ts             # TypeScript types
└── App.tsx                     # Main app with routes
```

---

Installation

Prerequisites
- Node.js 18+ 
- npm or yarn
- Backend server running (see Backend README)

Steps

```bash
1. Clone the repository
git clone <repository-url>
cd frontend

2. Install dependencies
npm install

3. Create environment file
cp .env.example .env

4. Start development server
npm run dev

 

Build for Production

```bash
Build
npm run build

Preview production build
npm run preview
```

---

Environment Variables

Create a `.env` file in the root directory:

```env
API Configuration
VITE_API_BASE_URL=http://localhost:3000/api

Optional: Debug mode
VITE_DEBUG=false

Optional: App name
VITE_APP_NAME=ShipLabels
```

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API URL | `http://localhost:3000/api` |
| `VITE_DEBUG` | Enable debug mode | `false` |

---

Pages & Components

1. Create Labels (`/create`)

A 4-step wizard for creating shipping labels:

Step 1: Upload CSV
- Drag & drop or click to upload CSV file
- Supports multiple CSV formats (see CSV Format section)
- Automatic address validation after upload
- Download template button

Step 2: Review Data
- View all uploaded shipments in a table
- Search by name, order number, address
- Edit individual rows
- Delete rows (single or bulk)
- Pagination (10 rows per page)
- Validation status indicators (Valid, Warning, Error)

Step 3: Select Shipping
- View shipping rates for each package
- Select Ground or Priority per row
- Bulk select buttons ("Select All Ground", "Select All Priority")
- Weight restrictions enforced (Ground < 1 lb only)
- Real-time cost calculation

Step 4: Purchase
- Select ship-from address (saved or new)
- Save new address for future use
- Order summary with total cost
- Label size selection (4×6 or A4)
- Terms acceptance
- Purchase and download labels

2. Order History (`/history`)

- View all past orders
- Filter by status (Purchased, Draft, Validated, etc.)
- Search by batch ID
- View order details modal
- Download labels for purchased orders
- Statistics (Total Orders, Total Spent, etc.)
- Pagination

3. Saved Addresses (`/addresses`)

- View all saved addresses in card grid
- Add new address
- Edit existing address
- Delete address
- Set default address
- Duplicate address
- Filter by type (Ship From / Ship To)
- Search addresses

---

State Management

Zustand Stores

1. `shippingStore.ts` - Label Creation Wizard

```typescript
interface ShippingState {
  // Data
  batch: Batch | null;
  shippingRates: Map<string, ShippingRate[]>;
  shippingSelections: Map<string, ShippingSelection>;
  
  // Settings
  labelSize: LabelSize;
  termsAccepted: boolean;
  
  // Results
  purchaseResult: PurchaseResult | null;
  
  // Actions
  setBatch(batch: Batch): void;
  updateBatchRow(row: BatchRow): void;
  deleteBatchRow(rowId: string): void;
  setShippingSelection(rowId: string, selection: ShippingSelection): void;
  applyBulkShipping(optionId: string): void;
  // ... more actions
}
```

2. `orderHistoryStore.ts` - Order History

```typescript
interface OrderHistoryState {
  orders: OrderHistoryItem[];
  selectedOrder: OrderHistoryItem | null;
  isLoading: boolean;
  pagination: Pagination;
  filters: OrderHistoryFilters;
  
  fetchOrders(): Promise<void>;
  fetchOrderDetails(batchId: string): Promise<void>;
  // ... more actions
}
```

3. `savedAddressesStore.ts` - Saved Addresses

```typescript
interface SavedAddressesState {
  addresses: SavedAddress[];
  isLoading: boolean;
  filters: AddressFilters;
  
  fetchAddresses(): Promise<void>;
  createAddress(data): Promise<SavedAddress>;
  updateAddress(id, data): Promise<SavedAddress>;
  deleteAddress(id): Promise<void>;
  setDefaultAddress(id): Promise<void>;
  // ... more actions
}
```

---

API Integration

API Client (`lib/api.ts`)

```typescript
// Base configuration
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Available APIs
export const batchApi = { ... };      // Batch/CSV operations
export const addressApi = { ... };    // Address validation
export const shippingApi = { ... };   // Shipping rates & purchase
export const orderHistoryApi = { ... }; // Order history
export const savedAddressesApi = { ... }; // Saved addresses
```

API Endpoints

Batch API
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/batch/upload` | Upload CSV file |
| GET | `/batch` | Get all batches |
| GET | `/batch/:batchId` | Get batch details |
| PATCH | `/batch/:batchId/rows/:rowId` | Update row |
| DELETE | `/batch/:batchId/rows/:rowId` | Delete row |
| PATCH | `/batch/:batchId/ship-from` | Set ship-from address |

Address API
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/address/validate-batch/:batchId` | Validate batch addresses |
| POST | `/address/validate` | Validate single address |
| GET | `/address/saved` | Get saved addresses |
| POST | `/address/saved` | Create saved address |
| PUT | `/address/saved/:id` | Update saved address |
| DELETE | `/address/saved/:id` | Delete saved address |
| PATCH | `/address/saved/:id/default` | Set as default |

Shipping API
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/shipping/rates/:batchId` | Get rates for batch |
| POST | `/shipping/select/:batchId/:rowId` | Select shipping for row |
| POST | `/shipping/select/:batchId` | Bulk select shipping |
| POST | `/shipping/purchase/:batchId` | Purchase labels |
| GET | `/shipping/labels/:batchId/download` | Download labels |

---

CSV Format Support

The system supports multiple CSV formats:
 
Supported Columns

| Column | Aliases | Required |
|--------|---------|----------|
| Name | `recipient.name`, `recipientName`, `name`, `to_name` | ✅ |
| Street | `recipient.street1`, `recipientStreet1`, `street`, `address` | ✅ |
| City | `recipient.city`, `recipientCity`, `city` | ✅ |
| State | `recipient.state`, `recipientState`, `state` | ✅ |
| ZIP | `recipient.zip`, `recipientZip`, `zip`, `postal` | ✅ |
| Weight (lbs) | `weight.lbs`, `weightLb`, `weight_lb` | ⚠️ |
| Weight (oz) | `weight.oz`, `weightOz`, `weight_oz`, `weight` | ⚠️ |
| Length | `length`, `pkg_length` | ❌ |
| Width | `width`, `pkg_width` | ❌ |
| Height | `height`, `pkg_height` | ❌ |
| Phone | `phone1`, `phone`, `recipientPhone` | ❌ |
| Order # | `order_no`, `reference`, `orderNumber` | ❌ |
| SKU | `item_sku`, `sku` | ❌ |

Dimension Format
Supports: `12x8x6`, `12 x 8 x 6`, `1286`

---

Shipping Rules

Service Options

| Service | Max Weight | Price | Delivery |
|---------|------------|-------|----------|
Package Weight    Available Services
─────────────────────────────────────
< 16 oz           Ground, Priority
≥ 16 oz           Priority only
> 1120 oz         Not supported
```

Price Tiers (Priority)

| Weight Range | Price |
|--------------|-------|
| 0 - 16 oz | $4.00 |
| 17 - 32 oz | $5.50 |
| 33 - 48 oz | $7.00 |
| 49 - 64 oz | $8.50 |
| 65+ oz | $10.00+ |

---

UI Components

Layout Components
- `AppLayout` - Main wrapper with sidebar
- `AppHeader` - Top navigation with theme toggle
- `AppSidebar` - Side navigation with links

Wizard Components
- `WizardContainer` - Step wizard wrapper
- `StepIndicator` - Progress indicator (1-4)
- `UploadStep` - CSV upload with drag & drop
- `ReviewStep` - Data table with edit/delete
- `ShippingStep` - Shipping selection cards
- `PurchaseStep` - Final purchase form

UI Primitives (Radix UI)
- Button, Input, Label
- Select, Checkbox, RadioGroup
- Dialog, Toast
Development
npm run dev         # Start dev server
npm run build       # Build for production
npm run preview     # Preview production build
npm run lint        # Run ESLint
npm run type-check  # Run TypeScript check
```

Code Style

- TypeScript strict mode
- ESLint + Prettier
- Tailwind CSS for styling
- Component-based architecture
- Zustand for state (no prop drilling)

---

File List (Modified/Created)

Core Files
```
src/lib/api.ts                    # API client with all endpoints
src/types/shipping.ts             # TypeScript type definitions
```

Store Files
```
src/store/shippingStore.ts        # Shipping wizard state
src/store/orderHistoryStore.ts    # Order history state
src/store/savedAddressesStore.ts  # Saved addresses state
```

Page Files
```
src/pages/Index.tsx               # Home page
src/pages/CreateLabels.tsx        # Create labels page
src/pages/OrderHistory.tsx        # Order history page
src/pages/SavedAddresses.tsx      # Saved addresses page
src/pages/NotFound.tsx            # 404 page
```

Component Files
```
src/components/layout/AppLayout.tsx
src/components/layout/AppHeader.tsx
src/components/layout/AppSidebar.tsx
src/components/wizard/WizardContainer.tsx
src/components/wizard/StepIndicator.tsx
src/components/wizard/EditRowModal.tsx
src/components/wizard/steps/UploadStep.tsx
src/components/wizard/steps/ReviewStep.tsx
src/components/wizard/steps/ShippingStep.tsx
src/components/wizard/steps/PurchaseStep.tsx
```

.env.example                      # Environment template

---

Backend Integration

This frontend requires the ShipLabels Backend API. See the Backend README for setup instructions.

Required Backend Endpoints
-  Batch upload & management
-  Address validation
-  Shipping rates & selection
-  Label purchase & download
-  Saved addresses CRUD

Backend URL
Default: `http://localhost:3000/api`

Configure via `VITE_API_BASE_URL` environment variable.

---
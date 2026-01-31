 // Batch and row types
export type RowStatus = 'valid' | 'warning' | 'error';

export interface Address {
  name: string;
  company?: string;
  street1: string;
  street2?: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone?: string;
  email?: string;
}

export interface PackageDetails {
  weight: number; // in ounces
  length: number;
  width: number;
  height: number;
}

export interface BatchRow {
  id: string;
  orderNumber: string;
  status: RowStatus;
  validationMessages: string[];
  recipient: Address;
  package: PackageDetails;
  selectedShippingOptionId?: string;
  shippingCost?: number;
}

export interface ValidationSummary {
  total: number;
  valid: number;
  warnings: number;
  errors: number;
}

export interface Batch {
  id: string;
  fileName: string;
  createdAt: string;
  validationSummary: ValidationSummary;
  rows: BatchRow[];
}

// Shipping types
export interface ShippingOption {
  id: string; // 'ground' or 'priority'
  carrier: string;
  service: string;
  estimatedDays: string;
  price: number;
  isGround: boolean;
}

export interface ShippingRates {
  rowId: string;
  options: ShippingOption[];
}

// Purchase types
export type LabelSize = 'A4' | '4x6';

export interface PurchaseRequest {
  batchId: string;
  labelSize: LabelSize;
}

export interface PurchaseResult {
  success: boolean;
  labelsCount: number;
  totalCost: number;
  downloadUrl?: string;
}

// API response types
export interface UploadResponse {
  batch: Batch;
}

export interface RatesResponse {
  rates: ShippingRates[];
}

// Wizard state
export type WizardStep = 1 | 2 | 3 | 4;

export interface ShippingSelection {
  rowId: string;
  optionId: string; // 'ground' or 'priority'
  price: number;
}

// Saved templates
export interface SavedAddress extends Address {
  id: string;
  label: string;
}

export interface SavedPackage extends PackageDetails {
  id: string;
  label: string;
}

// Backend specific types
export interface BackendBatchResponse {
  success: boolean;
  data: {
    batchId: string;
    filename: string;
    rowCount: number;
    status: string;
    currentStep: number;
    rows: BackendRow[];
    stats: {
      totalRows: number;
      validRows: number;
      warningRows: number;
      invalidRows: number;
      totalWeight: number;
      estimatedCost: number;
    };
  };
}

export interface BackendRow {
  _id: string;
  rowNumber: number;
  recipient: Address;
  package: {
    weight: number;
    weightUnit: string;
    length: number | null;
    width: number | null;
    height: number | null;
  };
  reference: string;
  sku: string;
  validation: {
    status: 'pending' | 'valid' | 'warning' | 'invalid';
    messages: string[];
    validatedAt: string | null;
  };
  shipping: {
    serviceType: 'ground' | 'priority' | null;
    rate: number | null;
    estimatedDelivery: string;
  };
}
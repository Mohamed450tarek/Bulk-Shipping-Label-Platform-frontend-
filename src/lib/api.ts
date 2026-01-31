 import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  Batch,
  BatchRow,
  UploadResponse,
  RatesResponse,
  PurchaseRequest,
  PurchaseResult,
  Address,
  PackageDetails,
} from '@/types/shipping';

// Configure your API base URL here
// const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor for auth tokens if needed
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const errorData = error.response?.data as { message?: string; code?: string } | undefined;
    const message = errorData?.message || error.message || 'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

// Transform backend batch response to frontend Batch type
const transformBatchResponse = (data: any): Batch => {
  const rows: BatchRow[] = (data.rows || []).map((row: any) => ({
    id: row._id || row.id,
    orderNumber: row.reference || row.sku || `Row ${row.rowNumber}`,
    status: mapValidationStatus(row.validation?.status),
    validationMessages: row.validation?.messages || [],
    recipient: {
      name: row.recipient?.name || '',
      company: row.recipient?.company || '',
      street1: row.recipient?.street1 || '',
      street2: row.recipient?.street2 || '',
      city: row.recipient?.city || '',
      state: row.recipient?.state || '',
      zip: row.recipient?.zip || '',
      country: row.recipient?.country || 'US',
      phone: row.recipient?.phone || '',
      email: row.recipient?.email || '',
    },
    package: {
      weight: row.package?.weight || 0,
      length: row.package?.length || 0,
      width: row.package?.width || 0,
      height: row.package?.height || 0,
    },
    selectedShippingOptionId: row.shipping?.serviceType || undefined,
    shippingCost: row.shipping?.rate || undefined,
  }));

  const validationSummary = {
    total: data.stats?.totalRows || rows.length,
    valid: data.stats?.validRows || rows.filter((r: BatchRow) => r.status === 'valid').length,
    warnings: data.stats?.warningRows || rows.filter((r: BatchRow) => r.status === 'warning').length,
    errors: data.stats?.invalidRows || rows.filter((r: BatchRow) => r.status === 'error').length,
  };

  return {
    id: data.batchId || data._id,
    fileName: data.originalFilename || 'Unknown',
    createdAt: data.createdAt || new Date().toISOString(),
    validationSummary,
    rows,
  };
};

// Map backend validation status to frontend RowStatus
const mapValidationStatus = (status?: string): 'valid' | 'warning' | 'error' => {
  switch (status) {
    case 'valid':
      return 'valid';
    case 'warning':
      return 'warning';
    case 'invalid':
    case 'error':
      return 'error';
    default:
      return 'warning'; // pending status treated as warning
  }
};

// Transform backend row response to frontend BatchRow type
const transformRowResponse = (row: any): BatchRow => ({
  id: row._id || row.id,
  orderNumber: row.reference || row.sku || `Row ${row.rowNumber}`,
  status: mapValidationStatus(row.validation?.status),
  validationMessages: row.validation?.messages || [],
  recipient: {
    name: row.recipient?.name || '',
    company: row.recipient?.company || '',
    street1: row.recipient?.street1 || '',
    street2: row.recipient?.street2 || '',
    city: row.recipient?.city || '',
    state: row.recipient?.state || '',
    zip: row.recipient?.zip || '',
    country: row.recipient?.country || 'US',
    phone: row.recipient?.phone || '',
    email: row.recipient?.email || '',
  },
  package: {
    weight: row.package?.weight || 0,
    length: row.package?.length || 0,
    width: row.package?.width || 0,
    height: row.package?.height || 0,
  },
  selectedShippingOptionId: row.shipping?.serviceType || undefined,
  shippingCost: row.shipping?.rate || undefined,
});

// Batch API
export const batchApi = {
  upload: async (file: File): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await apiClient.post('/batch/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    // Transform backend response to frontend format
    const batch = transformBatchResponse(response.data.data || response.data);
    return { batch };
  },

  getBatch: async (batchId: string): Promise<Batch> => {
    const response = await apiClient.get(`/batch/${batchId}`);
    return transformBatchResponse(response.data.data || response.data);
  },

  updateRow: async (
    batchId: string,
    rowId: string,
    data: { recipient?: Partial<Address>; package?: Partial<PackageDetails> }
  ): Promise<BatchRow> => {
    const response = await apiClient.patch(`/batch/${batchId}/rows/${rowId}`, data);
    return transformRowResponse(response.data.data || response.data);
  },

  deleteRow: async (batchId: string, rowId: string): Promise<void> => {
    await apiClient.delete(`/batch/${batchId}/rows/${rowId}`);
  },

  deleteRows: async (batchId: string, rowIds: string[]): Promise<void> => {
    // Backend doesn't have bulk delete, so we delete one by one
    await Promise.all(rowIds.map(rowId => apiClient.delete(`/batch/${batchId}/rows/${rowId}`)));
  },

  setShipFrom: async (batchId: string, shipFrom: Partial<Address>): Promise<void> => {
    await apiClient.patch(`/batch/${batchId}/ship-from`, shipFrom);
  },
};

// Address Validation API
export const addressApi = {
  validateBatch: async (batchId: string): Promise<{ valid: number; warning: number; invalid: number }> => {
    const response = await apiClient.post(`/address/validate-batch/${batchId}`);
    const data = response.data.data || response.data;
    return {
      valid: data.valid || 0,
      warning: data.warning || 0,
      invalid: data.invalid || 0,
    };
  },

  validate: async (address: Partial<Address>): Promise<{ status: string; messages: string[] }> => {
    const response = await apiClient.post('/address/validate', address);
    return response.data.data || response.data;
  },
};

// Shipping API
export const shippingApi = {
  getRates: async (batchId: string): Promise<RatesResponse> => {
    const response = await apiClient.get(`/shipping/rates/${batchId}`);
    const data = response.data.data || response.data;
    
    // Transform backend rates to frontend format
    const rates = (data.rows || []).map((row: any) => ({
      rowId: row.rowId,
      options: (row.rates || []).map((rate: any) => ({
        id: rate.serviceType,
        carrier: rate.serviceType === 'ground' ? 'USPS' : 'USPS',
        service: rate.serviceType === 'ground' ? 'Ground Advantage' : 'Priority Mail',
        estimatedDays: rate.estimatedDelivery || (rate.serviceType === 'ground' ? '5-7 days' : '1-3 days'),
        price: rate.rate,
        isGround: rate.serviceType === 'ground',
      })),
    }));
    
    return { rates };
  },

  selectShipping: async (batchId: string, rowId: string, serviceType: string): Promise<void> => {
    await apiClient.post(`/shipping/select/${batchId}/${rowId}`, { serviceType });
  },

  bulkSelectShipping: async (batchId: string, serviceType: string, strategy: string = 'all'): Promise<void> => {
    await apiClient.post(`/shipping/select/${batchId}`, { serviceType, strategy });
  },

  purchase: async (request: PurchaseRequest): Promise<PurchaseResult> => {
    const response = await apiClient.post(`/shipping/purchase/${request.batchId}`, {
      labelSize: request.labelSize,
    });
    
    const data = response.data.data || response.data;
    
    return {
      success: data.success || true,
      labelsCount: data.labelCount || data.labels?.length || 0,
      totalCost: data.totalCost || 0,
      downloadUrl: `/api/shipping/labels/${request.batchId}/download`,
    };
  },

  getPricing: async (): Promise<any> => {
    const response = await apiClient.get('/shipping/pricing');
    return response.data.data || response.data;
  },

  calculateRate: async (weight: number, service?: string): Promise<any> => {
    const params = new URLSearchParams({ weight: weight.toString() });
    if (service) params.append('service', service);
    
    const response = await apiClient.get(`/shipping/calculate?${params}`);
    return response.data.data || response.data;
  },
};

// Template download
export const getTemplateDownloadUrl = (): string => {
  return `${API_BASE_URL}/batch/template`;
};

// Labels download URL
export const getLabelsDownloadUrl = (batchId: string): string => {
  return `${API_BASE_URL}/shipping/labels/${batchId}/download`;
};

// Order History API
export const orderHistoryApi = {
  getOrders: async (params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  } = {}): Promise<{ batches: any[]; pagination: any }> => {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.status) queryParams.append('status', params.status);
    if (params.search) queryParams.append('search', params.search);

    const response = await apiClient.get(`/batch?${queryParams.toString()}`);
    
    // Backend returns { success: true, data: [...], pagination: {...} }
    const responseData = response.data;
    
    return {
      batches: responseData.data || [],
      pagination: responseData.pagination || { page: 1, limit: 20, total: 0, pages: 0 },
    };
  },

  getOrderDetails: async (batchId: string): Promise<any> => {
    const response = await apiClient.get(`/batch/${batchId}`);
    // Backend returns { success: true, data: {...} }
    return response.data.data || response.data;
  },

  downloadLabels: async (batchId: string): Promise<string> => {
    return `${API_BASE_URL}/shipping/labels/${batchId}/download`;
  },

  deleteOrder: async (batchId: string): Promise<void> => {
    await apiClient.delete(`/batch/${batchId}`);
  },
};

// Saved Addresses API
export const savedAddressesApi = {
  getAddresses: async (params: {
    type?: 'ship_from' | 'ship_to';
    search?: string;
  } = {}): Promise<any[]> => {
    const queryParams = new URLSearchParams();
    if (params.type) queryParams.append('type', params.type);
    if (params.search) queryParams.append('search', params.search);

    const response = await apiClient.get(`/address/saved?${queryParams.toString()}`);
    const data = response.data.data || response.data;
    return Array.isArray(data) ? data : [];
  },

  getAddressById: async (id: string): Promise<any> => {
    const response = await apiClient.get(`/address/saved/${id}`);
    return response.data.data || response.data;
  },

  createAddress: async (data: any): Promise<any> => {
    const response = await apiClient.post('/address/saved', data);
    return response.data.data || response.data;
  },

  updateAddress: async (id: string, data: any): Promise<any> => {
    const response = await apiClient.put(`/address/saved/${id}`, data);
    return response.data.data || response.data;
  },

  deleteAddress: async (id: string): Promise<void> => {
    await apiClient.delete(`/address/saved/${id}`);
  },

  setDefaultAddress: async (id: string): Promise<any> => {
    const response = await apiClient.patch(`/address/saved/${id}/default`);
    return response.data.data || response.data;
  },

  getDefaultShipFrom: async (): Promise<any | null> => {
    try {
      const response = await apiClient.get('/address/saved/default/ship-from');
      return response.data.data || response.data;
    } catch {
      return null;
    }
  },
};

export default apiClient;
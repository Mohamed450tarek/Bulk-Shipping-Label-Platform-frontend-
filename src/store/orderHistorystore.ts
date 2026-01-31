import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { orderHistoryApi } from '@/lib/api';

// Types
export interface OrderHistoryItem {
  batchId: string;
  originalFilename: string;
  status: 'draft' | 'validated' | 'shipping_selected' | 'purchased' | 'failed';
  currentStep: number;
  createdAt: string;
  updatedAt: string;
  purchasedAt?: string;
  shipFrom?: {
    name: string;
    company?: string;
    street1: string;
    street2?: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    phone?: string;
  };
  stats: {
    totalRows: number;
    validRows: number;
    warningRows: number;
    invalidRows: number;
    totalWeight: number;
    estimatedCost: number;
  };
  rows?: Array<{
    _id: string;
    rowNumber: number;
    recipient: {
      name: string;
      street1: string;
      street2?: string;
      city: string;
      state: string;
      zip: string;
    };
    package: {
      weight: number;
      length?: number;
      width?: number;
      height?: number;
    };
    shipping?: {
      serviceType: string;
      rate: number;
      estimatedDelivery?: string;
    };
    label?: {
      trackingNumber: string;
      labelUrl: string;
      purchasedAt: string;
    };
  }>;
}

export interface OrderHistoryFilters {
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface OrderHistoryState {
  // Data
  orders: OrderHistoryItem[];
  selectedOrder: OrderHistoryItem | null;
  
  // Loading states
  isLoading: boolean;
  isLoadingDetails: boolean;
  error: string | null;
  
  // Pagination
  pagination: Pagination;
  
  // Filters
  filters: OrderHistoryFilters;
  
  // Actions
  fetchOrders: () => Promise<void>;
  fetchOrderDetails: (batchId: string) => Promise<void>;
  refreshOrders: () => Promise<void>;
  
  setFilters: (filters: Partial<OrderHistoryFilters>) => void;
  clearFilters: () => void;
  setPage: (page: number) => void;
  
  selectOrder: (order: OrderHistoryItem) => void;
  clearSelectedOrder: () => void;
  
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  orders: [],
  selectedOrder: null,
  isLoading: false,
  isLoadingDetails: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  },
  filters: {},
};

export const useOrderHistoryStore = create<OrderHistoryState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      fetchOrders: async () => {
        const { pagination, filters } = get();
        
        set({ isLoading: true, error: null });
        
        try {
          const response = await orderHistoryApi.getOrders({
            page: pagination.page,
            limit: pagination.limit,
            ...filters,
          });
          
          set({
            orders: response.batches,
            pagination: response.pagination,
            isLoading: false,
          });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to fetch orders',
            isLoading: false,
          });
        }
      },

      fetchOrderDetails: async (batchId: string) => {
        set({ isLoadingDetails: true });
        
        try {
          const order = await orderHistoryApi.getOrderDetails(batchId);
          set({
            selectedOrder: order,
            isLoadingDetails: false,
          });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to fetch order details',
            isLoadingDetails: false,
          });
        }
      },

      refreshOrders: async () => {
        // Reset to first page and fetch
        set({ pagination: { ...get().pagination, page: 1 } });
        await get().fetchOrders();
      },

      setFilters: (newFilters) => {
        set({
          filters: { ...get().filters, ...newFilters },
          pagination: { ...get().pagination, page: 1 }, // Reset to page 1 on filter change
        });
      },

      clearFilters: () => {
        set({
          filters: {},
          pagination: { ...get().pagination, page: 1 },
        });
      },

      setPage: (page) => {
        set({
          pagination: { ...get().pagination, page },
        });
        get().fetchOrders();
      },

      selectOrder: (order) => {
        set({ selectedOrder: order });
      },

      clearSelectedOrder: () => {
        set({ selectedOrder: null });
      },

      setError: (error) => {
        set({ error });
      },

      reset: () => {
        set(initialState);
      },
    }),
    { name: 'order-history-store' }
  )
);
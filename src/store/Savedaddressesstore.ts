import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { savedAddressesApi } from '@/lib/api';

// Types
export interface SavedAddress {
  _id: string;
  label: string;
  type: 'ship_from' | 'ship_to';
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
  isDefault: boolean;
  validated: boolean;
  validatedAddress?: {
    street1: string;
    street2?: string;
    city: string;
    state: string;
    zip: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AddressFilters {
  type?: 'ship_from' | 'ship_to';
  search?: string;
}

interface SavedAddressesState {
  // Data
  addresses: SavedAddress[];
  selectedAddress: SavedAddress | null;
  
  // Loading states
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  
  // Filters
  filters: AddressFilters;
  
  // Actions
  fetchAddresses: () => Promise<void>;
  createAddress: (data: Omit<SavedAddress, '_id' | 'createdAt' | 'updatedAt' | 'validated' | 'validatedAddress'>) => Promise<SavedAddress>;
  updateAddress: (id: string, data: Partial<SavedAddress>) => Promise<SavedAddress>;
  deleteAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
  
  setFilters: (filters: Partial<AddressFilters>) => void;
  clearFilters: () => void;
  
  selectAddress: (address: SavedAddress | null) => void;
  getDefaultShipFrom: () => SavedAddress | undefined;
  getDefaultShipTo: () => SavedAddress | undefined;
  
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  addresses: [],
  selectedAddress: null,
  isLoading: false,
  isSaving: false,
  error: null,
  filters: {},
};

export const useSavedAddressesStore = create<SavedAddressesState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      fetchAddresses: async () => {
        set({ isLoading: true, error: null });
        
        try {
          const { filters } = get();
          const addresses = await savedAddressesApi.getAddresses(filters);
          set({ addresses, isLoading: false });
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to fetch addresses',
            isLoading: false,
          });
        }
      },

      createAddress: async (data) => {
        set({ isSaving: true, error: null });
        
        try {
          const newAddress = await savedAddressesApi.createAddress(data);
          
          set((state) => ({
            addresses: [...state.addresses, newAddress],
            isSaving: false,
          }));
          
          // If this is set as default, update other addresses
          if (newAddress.isDefault) {
            set((state) => ({
              addresses: state.addresses.map((addr) =>
                addr._id !== newAddress._id && addr.type === newAddress.type
                  ? { ...addr, isDefault: false }
                  : addr
              ),
            }));
          }
          
          return newAddress;
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to create address',
            isSaving: false,
          });
          throw error;
        }
      },

      updateAddress: async (id, data) => {
        set({ isSaving: true, error: null });
        
        try {
          const updatedAddress = await savedAddressesApi.updateAddress(id, data);
          
          set((state) => ({
            addresses: state.addresses.map((addr) =>
              addr._id === id ? updatedAddress : addr
            ),
            isSaving: false,
          }));
          
          // If this is set as default, update other addresses
          if (updatedAddress.isDefault) {
            set((state) => ({
              addresses: state.addresses.map((addr) =>
                addr._id !== id && addr.type === updatedAddress.type
                  ? { ...addr, isDefault: false }
                  : addr
              ),
            }));
          }
          
          return updatedAddress;
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to update address',
            isSaving: false,
          });
          throw error;
        }
      },

      deleteAddress: async (id) => {
        set({ isLoading: true, error: null });
        
        try {
          await savedAddressesApi.deleteAddress(id);
          
          set((state) => ({
            addresses: state.addresses.filter((addr) => addr._id !== id),
            isLoading: false,
          }));
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to delete address',
            isLoading: false,
          });
          throw error;
        }
      },

      setDefaultAddress: async (id) => {
        const address = get().addresses.find((a) => a._id === id);
        if (!address) return;

        set({ isSaving: true, error: null });
        
        try {
          await savedAddressesApi.setDefaultAddress(id);
          
          // Update local state
          set((state) => ({
            addresses: state.addresses.map((addr) => ({
              ...addr,
              isDefault: addr._id === id ? true : addr.type === address.type ? false : addr.isDefault,
            })),
            isSaving: false,
          }));
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Failed to set default address',
            isSaving: false,
          });
          throw error;
        }
      },

      setFilters: (newFilters) => {
        set((state) => ({
          filters: { ...state.filters, ...newFilters },
        }));
      },

      clearFilters: () => {
        set({ filters: {} });
      },

      selectAddress: (address) => {
        set({ selectedAddress: address });
      },

      getDefaultShipFrom: () => {
        return get().addresses.find((a) => a.type === 'ship_from' && a.isDefault);
      },

      getDefaultShipTo: () => {
        return get().addresses.find((a) => a.type === 'ship_to' && a.isDefault);
      },

      setError: (error) => {
        set({ error });
      },

      reset: () => {
        set(initialState);
      },
    }),
    { name: 'saved-addresses-store' }
  )
);
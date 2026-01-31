 import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  Batch,
  BatchRow,
  WizardStep,
  ShippingSelection,
  ShippingRates,
  LabelSize,
  PurchaseResult,
} from '@/types/shipping';

interface ShippingState {
  // Wizard state
  currentStep: WizardStep;
  canProceed: boolean;
  
  // Batch data
  batch: Batch | null;
  isLoading: boolean;
  error: string | null;
  
  // Row selections
  selectedRowIds: Set<string>;
  
  // Shipping data (Step 3)
  shippingRates: Map<string, ShippingRates>;
  shippingSelections: Map<string, ShippingSelection>;
  totalShippingCost: number;
  
  // Purchase data (Step 4)
  labelSize: LabelSize;
  termsAccepted: boolean;
  purchaseResult: PurchaseResult | null;
  
  // Actions
  setStep: (step: WizardStep) => void;
  nextStep: () => void;
  prevStep: () => void;
  
  setBatch: (batch: Batch) => void;
  updateBatchRow: (row: BatchRow) => void;
  updateBatchValidation: (validationSummary: { valid: number; warnings: number; errors: number }) => void;
  removeRows: (rowIds: string[]) => void;
  
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  toggleRowSelection: (rowId: string) => void;
  selectAllRows: () => void;
  clearRowSelection: () => void;
  setSelectedRows: (rowIds: string[]) => void;
  
  setShippingRates: (rates: ShippingRates[]) => void;
  setShippingSelection: (rowId: string, optionId: string, price: number) => void;
  clearShippingSelection: (rowId: string) => void;
  applyBulkShipping: (optionId: string) => void;
  
  setLabelSize: (size: LabelSize) => void;
  setTermsAccepted: (accepted: boolean) => void;
  setPurchaseResult: (result: PurchaseResult) => void;
  
  updateCanProceed: () => void;
  reset: () => void;
}

const initialState = {
  currentStep: 1 as WizardStep,
  canProceed: false,
  batch: null,
  isLoading: false,
  error: null,
  selectedRowIds: new Set<string>(),
  shippingRates: new Map<string, ShippingRates>(),
  shippingSelections: new Map<string, ShippingSelection>(),
  totalShippingCost: 0,
  labelSize: '4x6' as LabelSize,
  termsAccepted: false,
  purchaseResult: null,
};

export const useShippingStore = create<ShippingState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      setStep: (step) => {
        set({ currentStep: step });
        get().updateCanProceed();
      },

      nextStep: () => {
        const { currentStep } = get();
        if (currentStep < 4) {
          set({ currentStep: (currentStep + 1) as WizardStep });
          get().updateCanProceed();
        }
      },

      prevStep: () => {
        const { currentStep } = get();
        if (currentStep > 1) {
          set({ currentStep: (currentStep - 1) as WizardStep });
          get().updateCanProceed();
        }
      },

      setBatch: (batch) => {
        set({ batch, error: null });
        get().updateCanProceed();
      },

      updateBatchRow: (updatedRow) => {
        const { batch } = get();
        if (!batch) return;

        const updatedRows = batch.rows.map((row) =>
          row.id === updatedRow.id ? updatedRow : row
        );

        const validationSummary = {
          total: updatedRows.length,
          valid: updatedRows.filter((r) => r.status === 'valid').length,
          warnings: updatedRows.filter((r) => r.status === 'warning').length,
          errors: updatedRows.filter((r) => r.status === 'error').length,
        };

        set({
          batch: { ...batch, rows: updatedRows, validationSummary },
        });
        get().updateCanProceed();
      },

      updateBatchValidation: (summary) => {
        const { batch } = get();
        if (!batch) return;

        // Update row statuses based on validation
        // This is called after address validation API
        set({
          batch: {
            ...batch,
            validationSummary: {
              total: batch.rows.length,
              valid: summary.valid,
              warnings: summary.warnings,
              errors: summary.errors,
            },
          },
        });
        get().updateCanProceed();
      },

      removeRows: (rowIds) => {
        const { batch, selectedRowIds, shippingSelections } = get();
        if (!batch) return;

        const rowIdSet = new Set(rowIds);
        const updatedRows = batch.rows.filter((row) => !rowIdSet.has(row.id));

        const validationSummary = {
          total: updatedRows.length,
          valid: updatedRows.filter((r) => r.status === 'valid').length,
          warnings: updatedRows.filter((r) => r.status === 'warning').length,
          errors: updatedRows.filter((r) => r.status === 'error').length,
        };

        // Clean up selections
        const newSelectedRowIds = new Set(
          [...selectedRowIds].filter((id) => !rowIdSet.has(id))
        );

        const newShippingSelections = new Map(shippingSelections);
        rowIds.forEach((id) => newShippingSelections.delete(id));

        // Recalculate total
        let totalShippingCost = 0;
        newShippingSelections.forEach((selection) => {
          totalShippingCost += selection.price;
        });

        set({
          batch: { ...batch, rows: updatedRows, validationSummary },
          selectedRowIds: newSelectedRowIds,
          shippingSelections: newShippingSelections,
          totalShippingCost,
        });
        get().updateCanProceed();
      },

      setLoading: (loading) => set({ isLoading: loading }),

      setError: (error) => set({ error }),

      toggleRowSelection: (rowId) => {
        const { selectedRowIds } = get();
        const newSelection = new Set(selectedRowIds);
        if (newSelection.has(rowId)) {
          newSelection.delete(rowId);
        } else {
          newSelection.add(rowId);
        }
        set({ selectedRowIds: newSelection });
      },

      selectAllRows: () => {
        const { batch } = get();
        if (!batch) return;
        set({ selectedRowIds: new Set(batch.rows.map((row) => row.id)) });
      },

      clearRowSelection: () => {
        set({ selectedRowIds: new Set() });
      },

      setSelectedRows: (rowIds) => {
        set({ selectedRowIds: new Set(rowIds) });
      },

      setShippingRates: (rates) => {
        const ratesMap = new Map<string, ShippingRates>();
        rates.forEach((rate) => {
          ratesMap.set(rate.rowId, rate);
        });
        set({ shippingRates: ratesMap });
      },

      setShippingSelection: (rowId, optionId, price) => {
        const { shippingSelections } = get();
        const newSelections = new Map(shippingSelections);
        newSelections.set(rowId, { rowId, optionId, price });

        let totalShippingCost = 0;
        newSelections.forEach((selection) => {
          totalShippingCost += selection.price;
        });

        set({ shippingSelections: newSelections, totalShippingCost });
        get().updateCanProceed();
      },

      clearShippingSelection: (rowId) => {
        const { shippingSelections } = get();
        const newSelections = new Map(shippingSelections);
        newSelections.delete(rowId);

        let totalShippingCost = 0;
        newSelections.forEach((selection) => {
          totalShippingCost += selection.price;
        });

        set({ shippingSelections: newSelections, totalShippingCost });
        get().updateCanProceed();
      },

      applyBulkShipping: (optionId) => {
        const { batch, shippingRates, selectedRowIds } = get();
        if (!batch) return;

        const newSelections = new Map(get().shippingSelections);
        const rowsToSelect = selectedRowIds.size > 0 
          ? [...selectedRowIds] 
          : batch.rows.filter(r => r.status !== 'error').map(r => r.id);

        rowsToSelect.forEach((rowId) => {
          const rates = shippingRates.get(rowId);
          if (rates) {
            const option = rates.options.find((o) => o.id === optionId);
            if (option) {
              // Check weight restriction for ground shipping
              const row = batch.rows.find(r => r.id === rowId);
              if (row && option.isGround && row.package.weight >= 16) {
                // Skip ground for heavy packages
                return;
              }
              newSelections.set(rowId, { rowId, optionId, price: option.price });
            }
          }
        });

        let totalShippingCost = 0;
        newSelections.forEach((selection) => {
          totalShippingCost += selection.price;
        });

        set({ shippingSelections: newSelections, totalShippingCost });
        get().updateCanProceed();
      },

      setLabelSize: (labelSize) => set({ labelSize }),

      setTermsAccepted: (termsAccepted) => {
        set({ termsAccepted });
        get().updateCanProceed();
      },

      setPurchaseResult: (purchaseResult) => set({ purchaseResult }),

      updateCanProceed: () => {
        const { currentStep, batch, shippingSelections, termsAccepted } = get();

        let canProceed = false;

        switch (currentStep) {
          case 1:
            // Can proceed if we have a batch with at least one row
            canProceed = !!batch && batch.rows.length > 0;
            break;
          case 2:
            // Can proceed if we have valid or warning rows (not just errors)
            canProceed =
              !!batch &&
              batch.rows.filter((row) => row.status !== 'error').length > 0;
            break;
          case 3:
            // Can proceed if all eligible rows have shipping selected
            if (batch) {
              const eligibleRows = batch.rows.filter((row) => row.status !== 'error');
              canProceed =
                eligibleRows.length > 0 &&
                eligibleRows.every((row) => shippingSelections.has(row.id));
            }
            break;
          case 4:
            // Can proceed (purchase) if terms accepted
            canProceed = termsAccepted;
            break;
        }

        set({ canProceed });
      },

      reset: () => {
        set({
          ...initialState,
          selectedRowIds: new Set<string>(),
          shippingRates: new Map<string, ShippingRates>(),
          shippingSelections: new Map<string, ShippingSelection>(),
        });
      },
    }),
    { name: 'shipping-store' }
  )
);
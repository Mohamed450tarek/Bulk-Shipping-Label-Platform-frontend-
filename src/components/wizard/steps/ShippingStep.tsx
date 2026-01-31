 import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Truck, AlertTriangle, Trash2, Check, RefreshCw } from 'lucide-react';
import { useShippingStore } from '@/store/shippingStore';
import { shippingApi, batchApi } from '@/lib/api';
import { ShippingOption, BatchRow } from '@/types/shipping';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { TableSkeleton } from '@/components/ui/skeleton-loader';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function ShippingStep() {
  const {
    batch,
    shippingRates,
    shippingSelections,
    totalShippingCost,
    setShippingRates,
    setShippingSelection,
    applyBulkShipping,
    removeRows,
    isLoading,
    setLoading,
    setError,
  } = useShippingStore();
  const { toast } = useToast();

  const [loadingRates, setLoadingRates] = useState(false);
  const [deleteRowId, setDeleteRowId] = useState<string | null>(null);
  const [savingSelection, setSavingSelection] = useState<string | null>(null);

  useEffect(() => {
    if (batch && shippingRates.size === 0) {
      fetchRates();
    }
  }, [batch]);

  const fetchRates = async () => {
    if (!batch) return;

    setLoadingRates(true);
    try {
      const response = await shippingApi.getRates(batch.id);
      setShippingRates(response.rates);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to fetch shipping rates.');
      toast({
        title: 'Failed to load rates',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoadingRates(false);
    }
  };

  const handleShippingSelect = async (rowId: string, optionId: string) => {
    const rates = shippingRates.get(rowId);
    if (!rates) return;

    const option = rates.options.find((o) => o.id === optionId);
    if (!option) return;

    // Check weight rule: ground shipping not allowed for packages >= 16oz
    const row = batch?.rows.find((r) => r.id === rowId);
    if (row && option.isGround && row.package.weight >= 16) {
      toast({
        title: 'Shipping rule violation',
        description: 'Ground shipping is only available for packages under 16oz (1 lb).',
        variant: 'destructive',
      });
      return;
    }

    // Update local state immediately for responsive UI
    setShippingSelection(rowId, optionId, option.price);

    // Save to backend
    setSavingSelection(rowId);
    try {
      await shippingApi.selectShipping(batch!.id, rowId, optionId);
    } catch (error) {
      console.error('Failed to save shipping selection:', error);
      // Don't show error toast as the local state is already updated
    } finally {
      setSavingSelection(null);
    }
  };

  const handleBulkSelectGround = () => {
    applyBulkShipping('ground');
    toast({
      title: 'Ground shipping applied',
      description: 'Ground shipping selected for all eligible packages under 16oz.',
    });
  };

  const handleBulkSelectPriority = () => {
    applyBulkShipping('priority');
    toast({
      title: 'Priority shipping applied',
      description: 'Priority shipping selected for all packages.',
    });
  };

  const handleDeleteRow = async () => {
    if (!batch || !deleteRowId) return;

    setLoading(true);
    try {
      await batchApi.deleteRow(batch.id, deleteRowId);
      removeRows([deleteRowId]);
      toast({
        title: 'Row deleted',
        description: 'Row removed successfully.',
      });
    } catch (error) {
      toast({
        title: 'Delete failed',
        description: error instanceof Error ? error.message : 'Failed to delete row.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setDeleteRowId(null);
    }
  };

  const eligibleRows = batch?.rows.filter((row) => row.status !== 'error') || [];

  if (!batch) {
    return (
      <EmptyState
        variant="no-data"
        title="No orders to ship"
        description="Please complete the previous steps first."
      />
    );
  }

  if (loadingRates) {
    return <TableSkeleton rows={5} />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Summary Card */}
      <div className="card-elevated p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
              <Truck className="w-6 h-6 text-accent" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Shipping Cost</p>
              <p className="text-2xl font-bold text-foreground">${totalShippingCost.toFixed(2)}</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="text-right">
              <p className="text-sm text-muted-foreground">
                {shippingSelections.size} of {eligibleRows.length} selected
              </p>
              {shippingSelections.size === eligibleRows.length && eligibleRows.length > 0 && (
                <p className="text-sm text-accent flex items-center gap-1 justify-end mt-1">
                  <Check className="w-4 h-4" />
                  All shipping selected
                </p>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkSelectGround}
                disabled={loadingRates}
              >
                Select All Ground
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkSelectPriority}
                disabled={loadingRates}
              >
                Select All Priority
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchRates}
                disabled={loadingRates}
              >
                <RefreshCw className={cn("w-4 h-4", loadingRates && "animate-spin")} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Info */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div className="card-elevated p-4">
          <h4 className="font-medium text-foreground mb-2">Ground Shipping</h4>
          <p className="text-muted-foreground">Available for packages under 16oz (1 lb)</p>
          <p className="text-muted-foreground">Delivery: 5-7 business days</p>
          <p className="text-accent font-medium mt-2">From $2.50</p>
        </div>
        <div className="card-elevated p-4">
          <h4 className="font-medium text-foreground mb-2">Priority Shipping</h4>
          <p className="text-muted-foreground">Available for all packages up to 70 lbs</p>
          <p className="text-muted-foreground">Delivery: 1-3 business days</p>
          <p className="text-accent font-medium mt-2">From $4.00</p>
        </div>
      </div>

      {/* Rows */}
      <div className="space-y-3">
        {eligibleRows.map((row) => (
          <ShippingRowCard
            key={row.id}
            row={row}
            rates={shippingRates.get(row.id)?.options || []}
            selectedOptionId={shippingSelections.get(row.id)?.optionId}
            onSelect={(optionId) => handleShippingSelect(row.id, optionId)}
            onDelete={() => setDeleteRowId(row.id)}
            isSaving={savingSelection === row.id}
          />
        ))}
      </div>

      {eligibleRows.length === 0 && (
        <EmptyState
          variant="no-data"
          title="No eligible orders"
          description="All orders have errors and cannot be shipped."
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteRowId}
        onOpenChange={(open) => !open && setDeleteRowId(null)}
        title="Remove order?"
        description="This order will be removed from the batch and won't be shipped."
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={handleDeleteRow}
        isLoading={isLoading}
      />
    </motion.div>
  );
}

interface ShippingRowCardProps {
  row: BatchRow;
  rates: ShippingOption[];
  selectedOptionId?: string;
  onSelect: (optionId: string) => void;
  onDelete: () => void;
  isSaving?: boolean;
}

function ShippingRowCard({ row, rates, selectedOptionId, onSelect, onDelete, isSaving }: ShippingRowCardProps) {
  const selectedOption = rates.find((r) => r.id === selectedOptionId);
  const isOverweight = row.package.weight >= 16;

  // Filter out ground option if overweight
  const availableRates = rates.filter(rate => {
    if (isOverweight && rate.isGround) return false;
    return true;
  });

  return (
    <motion.div
      layout
      className={cn(
        'card-elevated p-4 transition-all',
        selectedOptionId && 'ring-2 ring-accent/30'
      )}
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        {/* Order Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-foreground">{row.orderNumber}</span>
            <StatusBadge status={row.status} />
            {isSaving && (
              <span className="text-xs text-muted-foreground animate-pulse">Saving...</span>
            )}
          </div>
          <p className="text-sm text-muted-foreground truncate">
            {row.recipient.name} • {row.recipient.city}, {row.recipient.state}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {row.package.weight} oz
            {row.package.length > 0 && (
              <> • {row.package.length}×{row.package.width}×{row.package.height}"</>
            )}
          </p>
        </div>

        {/* Shipping Selection */}
        <div className="flex items-center gap-3">
          <Select value={selectedOptionId || ''} onValueChange={onSelect}>
            <SelectTrigger className="w-[260px]">
              <SelectValue placeholder="Select shipping..." />
            </SelectTrigger>
            <SelectContent>
              {availableRates.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  <div className="flex items-center justify-between w-full gap-4">
                    <div>
                      <span className="font-medium">{option.carrier}</span>
                      <span className="text-muted-foreground"> - {option.service}</span>
                    </div>
                    <span className="font-semibold">${option.price.toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{option.estimatedDays}</p>
                </SelectItem>
              ))}
              {availableRates.length === 0 && (
                <SelectItem value="none" disabled>
                  No shipping options available
                </SelectItem>
              )}
            </SelectContent>
          </Select>

          {selectedOption && (
            <div className="text-right min-w-[80px]">
              <p className="font-bold text-foreground">${selectedOption.price.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">{selectedOption.estimatedDays}</p>
            </div>
          )}

          <button
            onClick={onDelete}
            className="p-2 hover:bg-destructive/10 rounded-lg transition-colors group"
          >
            <Trash2 className="w-4 h-4 text-muted-foreground group-hover:text-destructive" />
          </button>
        </div>
      </div>

      {isOverweight && (
        <div className="flex items-center gap-2 mt-3 p-2 bg-warning/10 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-warning-foreground" />
          <p className="text-xs text-warning-foreground">
            Package is 16oz or more ({(row.package.weight / 16).toFixed(1)} lbs). Ground shipping is not available.
          </p>
        </div>
      )}
    </motion.div>
  );
}
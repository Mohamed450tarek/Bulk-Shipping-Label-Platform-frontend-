 import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, Trash2, MoreHorizontal, Edit2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useShippingStore } from '@/store/shippingStore';
import { batchApi } from '@/lib/api';
import { BatchRow } from '@/types/shipping';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { StatusBadge } from '@/components/ui/status-badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { TableSkeleton } from '@/components/ui/skeleton-loader';
import { EditRowModal } from '@/components/wizard/EditRowModal';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const ROWS_PER_PAGE = 10;

export function ReviewStep() {
  const { batch, selectedRowIds, toggleRowSelection, selectAllRows, clearRowSelection, removeRows, isLoading, setLoading, setBatch } = useShippingStore();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [editingRow, setEditingRow] = useState<BatchRow | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [rowsToDelete, setRowsToDelete] = useState<string[]>([]);

  const filteredRows = useMemo(() => {
    if (!batch) return [];
    
    const query = searchQuery.toLowerCase();
    return batch.rows.filter((row) => {
      return (
        row.orderNumber.toLowerCase().includes(query) ||
        row.recipient.name.toLowerCase().includes(query) ||
        row.recipient.street1.toLowerCase().includes(query) ||
        row.recipient.city.toLowerCase().includes(query) ||
        row.recipient.state.toLowerCase().includes(query) ||
        row.recipient.zip.includes(query)
      );
    });
  }, [batch, searchQuery]);

  const totalPages = Math.ceil(filteredRows.length / ROWS_PER_PAGE);
  const paginatedRows = filteredRows.slice(
    (currentPage - 1) * ROWS_PER_PAGE,
    currentPage * ROWS_PER_PAGE
  );

  const allVisibleSelected = paginatedRows.length > 0 && paginatedRows.every((row) => selectedRowIds.has(row.id));
  const someSelected = selectedRowIds.size > 0;

  const handleSelectAll = () => {
    if (allVisibleSelected) {
      clearRowSelection();
    } else {
      selectAllRows();
    }
  };

  const handleDeleteRows = async () => {
    if (!batch || rowsToDelete.length === 0) return;

    setLoading(true);
    try {
      // Delete rows one by one (backend doesn't support bulk delete)
      for (const rowId of rowsToDelete) {
        await batchApi.deleteRow(batch.id, rowId);
      }
      
      removeRows(rowsToDelete);
      toast({
        title: 'Rows deleted',
        description: `${rowsToDelete.length} row(s) removed successfully.`,
      });
    } catch (error) {
      toast({
        title: 'Delete failed',
        description: error instanceof Error ? error.message : 'Failed to delete rows.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setDeleteConfirmOpen(false);
      setRowsToDelete([]);
      clearRowSelection();
    }
  };

  const handleBulkDelete = () => {
    setRowsToDelete([...selectedRowIds]);
    setDeleteConfirmOpen(true);
  };

  const handleSingleDelete = (rowId: string) => {
    setRowsToDelete([rowId]);
    setDeleteConfirmOpen(true);
  };

  const handleRowUpdated = async () => {
    // Refresh batch data after row update
    if (batch) {
      try {
        const updatedBatch = await batchApi.getBatch(batch.id);
        setBatch(updatedBatch);
      } catch (error) {
        console.error('Failed to refresh batch:', error);
      }
    }
    setEditingRow(null);
  };

  if (!batch) {
    return (
      <EmptyState
        variant="no-data"
        title="No data to review"
        description="Please upload a CSV file first."
      />
    );
  }

  if (isLoading && batch.rows.length === 0) {
    return <TableSkeleton rows={5} />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search by name, order, address, or ZIP..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-10"
          />
        </div>

        {someSelected && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2"
          >
            <span className="text-sm text-muted-foreground">
              {selectedRowIds.size} selected
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              disabled={isLoading}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Delete
            </Button>
          </motion.div>
        )}
      </div>

      {/* Summary Stats */}
      <div className="flex gap-4 text-sm">
        <span className="text-muted-foreground">
          Total: <span className="font-medium text-foreground">{batch.rows.length}</span>
        </span>
        <span className="text-muted-foreground">
          Valid: <span className="font-medium text-green-600">{batch.validationSummary.valid}</span>
        </span>
        <span className="text-muted-foreground">
          Warnings: <span className="font-medium text-yellow-600">{batch.validationSummary.warnings}</span>
        </span>
        <span className="text-muted-foreground">
          Errors: <span className="font-medium text-red-600">{batch.validationSummary.errors}</span>
        </span>
      </div>

      {/* Table */}
      <div className="border border-border rounded-xl overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted border-b border-border">
                <th className="w-12 px-4 py-3">
                  <Checkbox
                    checked={allVisibleSelected}
                    onCheckedChange={handleSelectAll}
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Order
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Recipient
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">
                  Package
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="w-12 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginatedRows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    'table-row-hover',
                    selectedRowIds.has(row.id) && 'bg-primary/5'
                  )}
                >
                  <td className="px-4 py-3">
                    <Checkbox
                      checked={selectedRowIds.has(row.id)}
                      onCheckedChange={() => toggleRowSelection(row.id)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-foreground">{row.orderNumber}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-foreground">{row.recipient.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {row.recipient.street1}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {row.recipient.city}, {row.recipient.state} {row.recipient.zip}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <p className="text-sm text-muted-foreground">
                      {row.package.weight} oz
                      {row.package.length > 0 && (
                        <> • {row.package.length}×{row.package.width}×{row.package.height}"</>
                      )}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                    {row.validationMessages.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-1 max-w-[200px] truncate" title={row.validationMessages.join(', ')}>
                        {row.validationMessages[0]}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                          <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditingRow(row)}>
                          <Edit2 className="w-4 h-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleSingleDelete(row.id)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {paginatedRows.length === 0 && (
          <EmptyState
            variant="no-results"
            title="No matching rows"
            description="Try adjusting your search query."
          />
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * ROWS_PER_PAGE + 1} to{' '}
            {Math.min(currentPage * ROWS_PER_PAGE, filteredRows.length)} of {filteredRows.length}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-foreground px-2">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <EditRowModal
        row={editingRow}
        open={!!editingRow}
        onClose={handleRowUpdated}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete rows?"
        description={`Are you sure you want to delete ${rowsToDelete.length} row(s)? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDeleteRows}
        isLoading={isLoading}
      />
    </motion.div>
  );
}
 import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, 
  Search, 
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Truck,
  CheckCircle,
  Clock,
  AlertCircle,
  RefreshCw,
  Filter,
  FileText,
  ExternalLink
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useOrderHistoryStore } from '@/store/orderHistorystore';
import { getLabelsDownloadUrl } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { TableSkeleton } from '@/components/ui/skeleton-loader';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { icon: any; className: string; label: string }> = {
    purchased: { 
      icon: CheckCircle, 
      className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      label: 'Purchased'
    },
    draft: { 
      icon: FileText, 
      className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
      label: 'Draft'
    },
    validated: { 
      icon: CheckCircle, 
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      label: 'Validated'
    },
    shipping_selected: { 
      icon: Truck, 
      className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
      label: 'Shipping Selected'
    },
    processing: { 
      icon: Clock, 
      className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
      label: 'Processing'
    },
    failed: { 
      icon: AlertCircle, 
      className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
      label: 'Failed'
    },
  };

  const { icon: Icon, className, label } = config[status] || config.draft;

  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium', className)}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}

// Order detail modal
function OrderDetailModal({ 
  order, 
  open, 
  onClose,
  onDownload 
}: { 
  order: any; 
  open: boolean; 
  onClose: () => void;
  onDownload: (batchId: string) => void;
}) {
  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Order Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">Status</p>
              <div className="mt-1">
                <StatusBadge status={order.status} />
              </div>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">Total Labels</p>
              <p className="text-xl font-bold text-foreground">{order.stats?.totalRows || order.rows?.length || 0}</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">Total Cost</p>
              <p className="text-xl font-bold text-foreground">${(order.stats?.estimatedCost || 0).toFixed(2)}</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground">Created</p>
              <p className="text-sm font-medium text-foreground">
                {new Date(order.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Batch ID */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Batch ID</p>
            <p className="font-mono text-sm">{order.batchId}</p>
          </div>

          {/* Ship From */}
          {order.shipFrom?.street1 && (
            <div className="p-4 border border-border rounded-lg">
              <h4 className="font-medium text-foreground mb-2">Ship From</h4>
              <p className="text-sm text-muted-foreground">
                {order.shipFrom.name}<br />
                {order.shipFrom.street1}<br />
                {order.shipFrom.street2 && <>{order.shipFrom.street2}<br /></>}
                {order.shipFrom.city}, {order.shipFrom.state} {order.shipFrom.zip}
              </p>
            </div>
          )}

          {/* Labels List */}
          <div>
            <h4 className="font-medium text-foreground mb-3">Labels ({order.rows?.length || 0})</h4>
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">#</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Recipient</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Address</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Service</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Tracking</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(order.rows || []).map((row: any, index: number) => (
                    <tr key={row._id || index} className="hover:bg-muted/50">
                      <td className="px-4 py-3 text-sm text-muted-foreground">{row.rowNumber || index + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground text-sm">{row.recipient?.name}</p>
                        {row.reference && <p className="text-xs text-muted-foreground">Order: {row.reference}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-muted-foreground">
                          {row.recipient?.street1}<br />
                          {row.recipient?.city}, {row.recipient?.state} {row.recipient?.zip}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          "text-xs px-2 py-1 rounded-full font-medium",
                          row.shipping?.serviceType === 'priority' 
                            ? 'bg-blue-100 text-blue-700' 
                            : 'bg-green-100 text-green-700'
                        )}>
                          {row.shipping?.serviceType?.toUpperCase() || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-mono text-muted-foreground">
                          {row.label?.trackingNumber || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-medium">
                          ${(row.shipping?.rate || 0).toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Download Button */}
          {order.status === 'purchased' && (
            <div className="flex justify-end">
              <Button onClick={() => onDownload(order.batchId)} className="btn-primary">
                <Download className="w-4 h-4 mr-2" />
                Download Labels
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Main OrderHistory component
const OrderHistory = () => {
  const { 
    orders, 
    isLoading, 
    error,
    pagination,
    filters,
    selectedOrder,
    fetchOrders,
    fetchOrderDetails,
    setFilters,
    setPage,
    selectOrder,
    clearSelectedOrder,
    refreshOrders
  } = useOrderHistoryStore();
  
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Fetch orders on mount and when filters change
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders, filters.status]);

  // Handle search
  const handleSearch = () => {
    setFilters({ search: searchQuery });
  };

  // Handle search on Enter
  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Handle status filter
  const handleStatusFilter = (status: string) => {
    setFilters({ status: status === 'all' ? undefined : status });
  };

  // Handle view order details
  const handleViewOrder = async (order: any) => {
    try {
      await fetchOrderDetails(order.batchId);
      setShowDetailModal(true);
    } catch (error) {
      // If fetch fails, use the order from list
      selectOrder(order);
      setShowDetailModal(true);
    }
  };

  // Handle download labels
  const handleDownloadLabels = (batchId: string) => {
    window.open(getLabelsDownloadUrl(batchId), '_blank');
    toast({
      title: 'Opening labels',
      description: 'Your labels are opening in a new tab.',
    });
  };

  // Handle refresh
  const handleRefresh = async () => {
    await refreshOrders();
    toast({
      title: 'Refreshed',
      description: 'Order history updated.',
    });
  };

  // Calculate stats from orders
  const stats = {
    total: pagination.total || orders.length,
    purchased: orders.filter(o => o.status === 'purchased').length,
    inProgress: orders.filter(o => ['draft', 'validated', 'shipping_selected'].includes(o.status)).length,
    totalSpent: orders
      .filter(o => o.status === 'purchased')
      .reduce((sum, o) => sum + (o.stats?.estimatedCost || 0), 0),
  };

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-primary" />
            </div>
            Order History
          </h1>
          <p className="text-muted-foreground mt-1">
            View and manage your past shipping orders
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row gap-4 mb-6"
        >
          {/* Search */}
          <div className="relative flex-1 max-w-md flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by batch ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="pl-10"
              />
            </div>
            <Button variant="outline" onClick={handleSearch}>
              Search
            </Button>
          </div>

          {/* Status Filter */}
          <Select
            value={filters.status || 'all'}
            onValueChange={handleStatusFilter}
          >
            <SelectTrigger className="w-[180px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="purchased">Purchased</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="validated">Validated</SelectItem>
              <SelectItem value="shipping_selected">Shipping Selected</SelectItem>
            </SelectContent>
          </Select>

          {/* Refresh Button */}
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={cn("w-4 h-4 mr-2", isLoading && "animate-spin")} />
            Refresh
          </Button>
        </motion.div>

        {/* Stats Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6"
        >
          <div className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">Total Orders</p>
            <p className="text-2xl font-bold text-foreground">{stats.total}</p>
          </div>
          <div className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">Purchased</p>
            <p className="text-2xl font-bold text-green-600">{stats.purchased}</p>
          </div>
          <div className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">In Progress</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.inProgress}</p>
          </div>
          <div className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">Total Spent</p>
            <p className="text-2xl font-bold text-foreground">${stats.totalSpent.toFixed(2)}</p>
          </div>
        </motion.div>

        {/* Orders Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {isLoading && orders.length === 0 ? (
            <TableSkeleton rows={5} />
          ) : error ? (
            <EmptyState
              variant="error"
              title="Error loading orders"
              description={error}
            />
          ) : orders.length === 0 ? (
            <EmptyState
              variant="no-data"
              title="No orders yet"
              description="Your shipping orders will appear here once you create them."
            />
          ) : (
            <div className="border border-border rounded-xl overflow-hidden bg-card">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted border-b border-border">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Batch ID
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        File
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Labels
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Cost
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    <AnimatePresence>
                      {orders.map((order, index) => (
                        <motion.tr
                          key={order.batchId}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.03 }}
                          className="hover:bg-muted/50 transition-colors"
                        >
                          <td className="px-4 py-4">
                            <span className="font-mono text-sm text-foreground">
                              {order.batchId.length > 25 
                                ? `${order.batchId.slice(0, 12)}...${order.batchId.slice(-8)}`
                                : order.batchId
                              }
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-sm text-foreground">
                              {order.originalFilename || 'N/A'}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-sm font-medium text-foreground">
                              {order.stats?.totalRows || order.rows?.length || 0}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-sm font-medium text-foreground">
                              ${(order.stats?.estimatedCost || 0).toFixed(2)}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge status={order.status} />
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-sm text-muted-foreground">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewOrder(order)}
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              {order.status === 'purchased' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDownloadLabels(order.batchId)}
                                  title="Download Labels"
                                >
                                  <Download className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.pages} ({pagination.total} orders)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(pagination.page - 1)}
                      disabled={pagination.page === 1}
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(pagination.page + 1)}
                      disabled={pagination.page === pagination.pages}
                    >
                      Next
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* Order Detail Modal */}
        <OrderDetailModal
          order={selectedOrder}
          open={showDetailModal}
          onClose={() => {
            setShowDetailModal(false);
            clearSelectedOrder();
          }}
          onDownload={handleDownloadLabels}
        />
      </div>
    </AppLayout>
  );
};

export default OrderHistory;
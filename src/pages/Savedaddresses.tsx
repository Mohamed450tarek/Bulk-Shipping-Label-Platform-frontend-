import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Plus,
  Search,
  Edit2,
  Trash2,
  Star,
  Building2,
  Home,
  MoreHorizontal,
  RefreshCw,
  Check,
  Copy
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useSavedAddressesStore, SavedAddress } from '@/store/Savedaddressesstore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// Address type badge
function AddressTypeBadge({ type }: { type: 'ship_from' | 'ship_to' }) {
  const config = {
    ship_from: {
      icon: Building2,
      label: 'Ship From',
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    },
    ship_to: {
      icon: Home,
      label: 'Ship To',
      className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    },
  };

  const { icon: Icon, label, className } = config[type];

  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium', className)}>
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}

// Address Card Component
function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  onCopy,
}: {
  address: SavedAddress;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
  onCopy: () => void;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className={cn(
        'card-elevated p-4 relative group transition-all',
        address.isDefault && 'ring-2 ring-primary/50'
      )}
    >
      {/* Default Badge */}
      {address.isDefault && (
        <div className="absolute -top-2 -right-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary text-primary-foreground">
            <Star className="w-3 h-3 fill-current" />
            Default
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-foreground">{address.label}</h3>
          <AddressTypeBadge type={address.type} />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-2 hover:bg-muted rounded-lg transition-colors opacity-0 group-hover:opacity-100">
              <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEdit}>
              <Edit2 className="w-4 h-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onCopy}>
              <Copy className="w-4 h-4 mr-2" />
              Duplicate
            </DropdownMenuItem>
            {!address.isDefault && (
              <DropdownMenuItem onClick={onSetDefault}>
                <Star className="w-4 h-4 mr-2" />
                Set as Default
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Address Details */}
      <div className="space-y-1 text-sm">
        <p className="font-medium text-foreground">{address.name}</p>
        {address.company && (
          <p className="text-muted-foreground">{address.company}</p>
        )}
        <p className="text-muted-foreground">{address.street1}</p>
        {address.street2 && (
          <p className="text-muted-foreground">{address.street2}</p>
        )}
        <p className="text-muted-foreground">
          {address.city}, {address.state} {address.zip}
        </p>
        {address.phone && (
          <p className="text-muted-foreground">{address.phone}</p>
        )}
      </div>

      {/* Validation Status */}
      {address.validated && (
        <div className="mt-3 flex items-center gap-1 text-xs text-green-600">
          <Check className="w-3.5 h-3.5" />
          Verified
        </div>
      )}
    </motion.div>
  );
}

// Add/Edit Address Modal
function AddressModal({
  open,
  onClose,
  address,
  onSave,
  isLoading,
}: {
  open: boolean;
  onClose: () => void;
  address: SavedAddress | null;
  onSave: (data: Partial<SavedAddress>) => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState<Partial<SavedAddress>>({
    label: '',
    type: 'ship_from',
    name: '',
    company: '',
    street1: '',
    street2: '',
    city: '',
    state: '',
    zip: '',
    country: 'US',
    phone: '',
    email: '',
    isDefault: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when modal opens/closes or address changes
  useEffect(() => {
    if (open) {
      if (address) {
        setFormData({
          label: address.label || '',
          type: address.type || 'ship_from',
          name: address.name || '',
          company: address.company || '',
          street1: address.street1 || '',
          street2: address.street2 || '',
          city: address.city || '',
          state: address.state || '',
          zip: address.zip || '',
          country: address.country || 'US',
          phone: address.phone || '',
          email: address.email || '',
          isDefault: address.isDefault || false,
        });
      } else {
        setFormData({
          label: '',
          type: 'ship_from',
          name: '',
          company: '',
          street1: '',
          street2: '',
          city: '',
          state: '',
          zip: '',
          country: 'US',
          phone: '',
          email: '',
          isDefault: false,
        });
      }
      setErrors({});
    }
  }, [open, address]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.label?.trim()) newErrors.label = 'Label is required';
    if (!formData.name?.trim()) newErrors.name = 'Name is required';
    if (!formData.street1?.trim()) newErrors.street1 = 'Street is required';
    if (!formData.city?.trim()) newErrors.city = 'City is required';
    if (!formData.state?.trim()) newErrors.state = 'State is required';
    if (!formData.zip?.trim()) newErrors.zip = 'ZIP is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSave(formData);
    }
  };

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            {address ? 'Edit Address' : 'Add New Address'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Label & Type */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="label">Label *</Label>
              <Input
                id="label"
                value={formData.label}
                onChange={(e) => handleChange('label', e.target.value)}
                placeholder="e.g., Main Warehouse"
                className={errors.label ? 'border-destructive' : ''}
              />
              {errors.label && <p className="text-xs text-destructive mt-1">{errors.label}</p>}
            </div>
            <div>
              <Label htmlFor="type">Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => handleChange('type', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ship_from">Ship From</SelectItem>
                  <SelectItem value="ship_to">Ship To</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Name & Company */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Full name"
                className={errors.name ? 'border-destructive' : ''}
              />
              {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
            </div>
            <div>
              <Label htmlFor="company">Company</Label>
              <Input
                id="company"
                value={formData.company}
                onChange={(e) => handleChange('company', e.target.value)}
                placeholder="Company name"
              />
            </div>
          </div>

          {/* Street 1 */}
          <div>
            <Label htmlFor="street1">Street Address *</Label>
            <Input
              id="street1"
              value={formData.street1}
              onChange={(e) => handleChange('street1', e.target.value)}
              placeholder="123 Main Street"
              className={errors.street1 ? 'border-destructive' : ''}
            />
            {errors.street1 && <p className="text-xs text-destructive mt-1">{errors.street1}</p>}
          </div>

          {/* Street 2 */}
          <div>
            <Label htmlFor="street2">Apt, Suite, etc.</Label>
            <Input
              id="street2"
              value={formData.street2}
              onChange={(e) => handleChange('street2', e.target.value)}
              placeholder="Apt 4B"
            />
          </div>

          {/* City, State, ZIP */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => handleChange('city', e.target.value)}
                placeholder="City"
                className={errors.city ? 'border-destructive' : ''}
              />
              {errors.city && <p className="text-xs text-destructive mt-1">{errors.city}</p>}
            </div>
            <div>
              <Label htmlFor="state">State *</Label>
              <Input
                id="state"
                value={formData.state}
                onChange={(e) => handleChange('state', e.target.value.toUpperCase())}
                placeholder="CA"
                maxLength={2}
                className={errors.state ? 'border-destructive' : ''}
              />
              {errors.state && <p className="text-xs text-destructive mt-1">{errors.state}</p>}
            </div>
            <div>
              <Label htmlFor="zip">ZIP *</Label>
              <Input
                id="zip"
                value={formData.zip}
                onChange={(e) => handleChange('zip', e.target.value)}
                placeholder="12345"
                className={errors.zip ? 'border-destructive' : ''}
              />
              {errors.zip && <p className="text-xs text-destructive mt-1">{errors.zip}</p>}
            </div>
          </div>

          {/* Phone & Email */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder="555-123-4567"
                type="tel"
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="email@example.com"
                type="email"
              />
            </div>
          </div>

          {/* Default Checkbox */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isDefault}
              onChange={(e) => handleChange('isDefault', e.target.checked)}
              className="rounded border-border"
            />
            <span className="text-sm text-foreground">Set as default {formData.type === 'ship_from' ? 'ship from' : 'ship to'} address</span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Saving...' : address ? 'Update Address' : 'Add Address'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Main SavedAddresses Page
const SavedAddresses = () => {
  const {
    addresses,
    isLoading,
    error,
    filters,
    fetchAddresses,
    createAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    setFilters,
  } = useSavedAddressesStore();

  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null);
  const [deletingAddress, setDeletingAddress] = useState<SavedAddress | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch addresses on mount
  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  // Filter addresses by search
  const filteredAddresses = addresses.filter((addr) => {
    const query = searchQuery.toLowerCase();
    return (
      addr.label.toLowerCase().includes(query) ||
      addr.name.toLowerCase().includes(query) ||
      addr.city.toLowerCase().includes(query) ||
      addr.street1.toLowerCase().includes(query)
    );
  });

  // Handle save (create or update)
  const handleSave = async (data: Partial<SavedAddress>) => {
    setIsSaving(true);
    try {
      if (editingAddress) {
        await updateAddress(editingAddress._id, data);
        toast({
          title: 'Address updated',
          description: 'Your address has been updated successfully.',
        });
      } else {
        await createAddress(data as Omit<SavedAddress, '_id'>);
        toast({
          title: 'Address added',
          description: 'Your new address has been saved.',
        });
      }
      setShowAddModal(false);
      setEditingAddress(null);
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save address.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!deletingAddress) return;

    try {
      await deleteAddress(deletingAddress._id);
      toast({
        title: 'Address deleted',
        description: 'The address has been removed.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete address.',
        variant: 'destructive',
      });
    } finally {
      setDeletingAddress(null);
    }
  };

  // Handle set default
  const handleSetDefault = async (address: SavedAddress) => {
    try {
      await setDefaultAddress(address._id);
      toast({
        title: 'Default updated',
        description: `"${address.label}" is now your default ${address.type === 'ship_from' ? 'ship from' : 'ship to'} address.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to set default.',
        variant: 'destructive',
      });
    }
  };

  // Handle copy/duplicate
  const handleCopy = (address: SavedAddress) => {
    setEditingAddress(null);
    setShowAddModal(true);
    // Pre-fill the form with copied data (without _id and with modified label)
    setTimeout(() => {
      setEditingAddress({
        ...address,
        _id: '', // Clear ID to create new
        label: `${address.label} (Copy)`,
        isDefault: false,
      } as SavedAddress);
    }, 100);
  };

  // Get stats
  const shipFromCount = addresses.filter((a) => a.type === 'ship_from').length;
  const shipToCount = addresses.filter((a) => a.type === 'ship_to').length;

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              Saved Addresses
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your shipping addresses for quick access
            </p>
          </div>

          <Button onClick={() => setShowAddModal(true)} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Add Address
          </Button>
        </motion.div>

        {/* Filters & Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row gap-4 mb-6"
        >
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search addresses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Type Filter */}
          <Select
            value={filters.type || 'all'}
            onValueChange={(value) => setFilters({ type: value === 'all' ? undefined : value as any })}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="ship_from">Ship From</SelectItem>
              <SelectItem value="ship_to">Ship To</SelectItem>
            </SelectContent>
          </Select>

          {/* Refresh */}
          <Button variant="outline" onClick={() => fetchAddresses()} disabled={isLoading}>
            <RefreshCw className={cn('w-4 h-4 mr-2', isLoading && 'animate-spin')} />
            Refresh
          </Button>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-3 gap-4 mb-6"
        >
          <div className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">Total Addresses</p>
            <p className="text-2xl font-bold text-foreground">{addresses.length}</p>
          </div>
          <div className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">Ship From</p>
            <p className="text-2xl font-bold text-blue-600">{shipFromCount}</p>
          </div>
          <div className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">Ship To</p>
            <p className="text-2xl font-bold text-green-600">{shipToCount}</p>
          </div>
        </motion.div>

        {/* Addresses Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {isLoading && addresses.length === 0 ? (
            <TableSkeleton rows={4} />
          ) : filteredAddresses.length === 0 ? (
            <EmptyState
              variant="no-data"
              title={searchQuery ? 'No matching addresses' : 'No saved addresses'}
              description={
                searchQuery
                  ? 'Try adjusting your search query.'
                  : 'Add your first address to get started.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence>
                {filteredAddresses
                  .filter((addr) => !filters.type || addr.type === filters.type)
                  .map((address) => (
                    <AddressCard
                      key={address._id}
                      address={address}
                      onEdit={() => {
                        setEditingAddress(address);
                        setShowAddModal(true);
                      }}
                      onDelete={() => setDeletingAddress(address)}
                      onSetDefault={() => handleSetDefault(address)}
                      onCopy={() => handleCopy(address)}
                    />
                  ))}
              </AnimatePresence>
            </div>
          )}
        </motion.div>

        {/* Add/Edit Modal */}
        <AddressModal
          open={showAddModal}
          onClose={() => {
            setShowAddModal(false);
            setEditingAddress(null);
          }}
          address={editingAddress}
          onSave={handleSave}
          isLoading={isSaving}
        />

        {/* Delete Confirmation */}
        <ConfirmDialog
          open={!!deletingAddress}
          onOpenChange={(open) => !open && setDeletingAddress(null)}
          title="Delete Address?"
          description={`Are you sure you want to delete "${deletingAddress?.label}"? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="destructive"
          onConfirm={handleDelete}
        />
      </div>
    </AppLayout>
  );
};

export default SavedAddresses;
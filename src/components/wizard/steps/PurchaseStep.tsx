 import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, CheckCircle, Download, ArrowRight, FileText, MapPin, BookMarked, Plus } from 'lucide-react';
import { useShippingStore } from '@/store/shippingStore';
import { useSavedAddressesStore } from '@/store/Savedaddressesstore';
import { shippingApi, batchApi, savedAddressesApi, getLabelsDownloadUrl } from '@/lib/api';
import { LabelSize, Address } from '@/types/shipping';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { EmptyState } from '@/components/ui/empty-state';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type AddressMode = 'saved' | 'new';

export function PurchaseStep() {
  const {
    batch,
    shippingSelections,
    totalShippingCost,
    labelSize,
    termsAccepted,
    purchaseResult,
    setLabelSize,
    setTermsAccepted,
    setPurchaseResult,
    isLoading,
    setLoading,
  } = useShippingStore();

  const { addresses, fetchAddresses } = useSavedAddressesStore();
  const { toast } = useToast();

  const [isPurchasing, setIsPurchasing] = useState(false);
  const [addressMode, setAddressMode] = useState<AddressMode>('new');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [newAddressLabel, setNewAddressLabel] = useState('');
  const [addressesLoaded, setAddressesLoaded] = useState(false);
  
  const [shipFrom, setShipFrom] = useState<Partial<Address>>({
    name: '',
    company: '',
    street1: '',
    street2: '',
    city: '',
    state: '',
    zip: '',
    country: 'US',
    phone: '',
  });
  const [shipFromErrors, setShipFromErrors] = useState<Record<string, string>>({});

  // Fetch saved addresses on mount
  useEffect(() => {
    const loadAddresses = async () => {
      await fetchAddresses();
      setAddressesLoaded(true);
    };
    loadAddresses();
  }, [fetchAddresses]);

  // Get ship_from addresses only
  const shipFromAddresses = addresses.filter((a) => a.type === 'ship_from');

  // Auto-select default address ONLY on first load
  useEffect(() => {
    if (addressesLoaded && shipFromAddresses.length > 0 && !selectedAddressId && addressMode === 'new') {
      const defaultAddress = shipFromAddresses.find((a) => a.isDefault);
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress._id);
        setAddressMode('saved');
      }
    }
  }, [addressesLoaded, shipFromAddresses.length]);

  // Get selected address details
  const selectedAddress = shipFromAddresses.find((a) => a._id === selectedAddressId);

  const selectedCount = shippingSelections.size;

  const validateShipFrom = (): boolean => {
    if (addressMode === 'saved' && selectedAddressId) {
      return true;
    }

    const errors: Record<string, string> = {};
    
    if (!shipFrom.name?.trim()) errors.name = 'Name is required';
    if (!shipFrom.street1?.trim()) errors.street1 = 'Street address is required';
    if (!shipFrom.city?.trim()) errors.city = 'City is required';
    if (!shipFrom.state?.trim()) errors.state = 'State is required';
    if (!shipFrom.zip?.trim()) errors.zip = 'ZIP code is required';
    
    setShipFromErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const getShipFromData = (): Partial<Address> => {
    if (addressMode === 'saved' && selectedAddress) {
      return {
        name: selectedAddress.name,
        company: selectedAddress.company,
        street1: selectedAddress.street1,
        street2: selectedAddress.street2,
        city: selectedAddress.city,
        state: selectedAddress.state,
        zip: selectedAddress.zip,
        country: selectedAddress.country || 'US',
        phone: selectedAddress.phone,
      };
    }
    return shipFrom;
  };

  const handlePurchase = async () => {
    if (!batch || !termsAccepted) return;

    // Validate address
    if (addressMode === 'saved' && !selectedAddressId) {
      toast({
        title: 'No address selected',
        description: 'Please select a saved address or enter a new one.',
        variant: 'destructive',
      });
      return;
    }

    if (addressMode === 'new' && !validateShipFrom()) {
      toast({
        title: 'Missing ship-from address',
        description: 'Please fill in all required ship-from address fields.',
        variant: 'destructive',
      });
      return;
    }

    // Validate all rows have shipping selected
    const eligibleRows = batch.rows.filter((row) => row.status !== 'error');
    const missingShipping = eligibleRows.filter((row) => !shippingSelections.has(row.id));
    if (missingShipping.length > 0) {
      toast({
        title: 'Missing shipping selection',
        description: `${missingShipping.length} rows don't have shipping selected. Please go back and select shipping for all rows.`,
        variant: 'destructive',
      });
      return;
    }

    setIsPurchasing(true);
    setLoading(true);

    try {
      // Save new address if requested
      if (addressMode === 'new' && saveNewAddress && newAddressLabel.trim()) {
        try {
          await savedAddressesApi.createAddress({
            label: newAddressLabel.trim(),
            type: 'ship_from',
            ...shipFrom,
            isDefault: shipFromAddresses.length === 0,
          });
          toast({
            title: 'Address saved',
            description: 'Your new address has been saved for future use.',
          });
          fetchAddresses();
        } catch (error) {
          console.error('Failed to save address:', error);
        }
      }

      // Set ship-from address
      const shipFromData = getShipFromData();
      await batchApi.setShipFrom(batch.id, shipFromData);

      // Save all shipping selections to backend
      const selectionPromises: Promise<void>[] = [];
      shippingSelections.forEach((selection, rowId) => {
        selectionPromises.push(
          shippingApi.selectShipping(batch.id, rowId, selection.optionId)
        );
      });
      await Promise.all(selectionPromises);

      // Purchase labels
      const result = await shippingApi.purchase({
        batchId: batch.id,
        labelSize,
      });

      setPurchaseResult(result);
      toast({
        title: 'Purchase successful!',
        description: `${result.labelsCount} labels created.`,
      });
    } catch (error) {
      toast({
        title: 'Purchase failed',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsPurchasing(false);
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (batch?.id) {
      window.open(getLabelsDownloadUrl(batch.id), '_blank');
    } else if (purchaseResult?.downloadUrl) {
      window.open(purchaseResult.downloadUrl, '_blank');
    }
  };

  // Handle switching between saved and new address
  const handleUseSavedAddress = (addressId: string) => {
    setSelectedAddressId(addressId);
    setAddressMode('saved');
  };

  const handleUseNewAddress = () => {
    setAddressMode('new');
    setSelectedAddressId('');
  };

  if (!batch) {
    return (
      <EmptyState
        variant="no-data"
        title="No orders to purchase"
        description="Please complete the previous steps first."
      />
    );
  }

  // Success State
  if (purchaseResult?.success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto text-center py-12"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
          className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
        >
          <CheckCircle className="w-10 h-10 text-green-600" />
        </motion.div>

        <h2 className="text-2xl font-bold text-foreground mb-2">
          Purchase Complete!
        </h2>
        <p className="text-muted-foreground mb-8">
          Your shipping labels have been created successfully.
        </p>

        <div className="card-elevated p-6 mb-8 text-left">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Labels Created</p>
              <p className="text-xl font-bold text-foreground">{purchaseResult.labelsCount}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Cost</p>
              <p className="text-xl font-bold text-foreground">
                ${purchaseResult.totalCost.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Label Size</p>
              <p className="text-xl font-bold text-foreground">{labelSize}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Batch ID</p>
              <p className="text-sm font-bold text-foreground font-mono">{batch.id.slice(0, 15)}...</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={handleDownload} className="btn-primary">
            <Download className="w-4 h-4 mr-2" />
            Download Labels
          </Button>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Create New Batch
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto space-y-6"
    >
      {/* Ship From Address */}
      <div className="card-elevated p-6">
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-primary" />
          Ship From Address
        </h3>

        {/* Address Mode Toggle */}
        <div className="flex gap-2 mb-4">
          <Button
            type="button"
            variant={addressMode === 'saved' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              if (shipFromAddresses.length > 0) {
                setAddressMode('saved');
                if (!selectedAddressId && shipFromAddresses.length > 0) {
                  setSelectedAddressId(shipFromAddresses[0]._id);
                }
              } else {
                toast({
                  title: 'No saved addresses',
                  description: 'You don\'t have any saved addresses yet.',
                });
              }
            }}
            disabled={shipFromAddresses.length === 0}
            className="flex items-center gap-2"
          >
            <BookMarked className="w-4 h-4" />
            Use Saved ({shipFromAddresses.length})
          </Button>
          <Button
            type="button"
            variant={addressMode === 'new' ? 'default' : 'outline'}
            size="sm"
            onClick={handleUseNewAddress}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Address
          </Button>
        </div>

        {/* Saved Address Selection */}
        {addressMode === 'saved' && shipFromAddresses.length > 0 && (
          <div className="space-y-3">
            <Label>Select Address</Label>
            <div className="space-y-2">
              {shipFromAddresses.map((addr) => (
                <div
                  key={addr._id}
                  onClick={() => handleUseSavedAddress(addr._id)}
                  className={cn(
                    'p-4 rounded-lg border-2 cursor-pointer transition-all',
                    selectedAddressId === addr._id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{addr.label}</span>
                        {addr.isDefault && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Default</span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{addr.name}</p>
                      <p className="text-sm text-muted-foreground">{addr.street1}</p>
                      <p className="text-sm text-muted-foreground">
                        {addr.city}, {addr.state} {addr.zip}
                      </p>
                    </div>
                    {selectedAddressId === addr._id && (
                      <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* New Address Form */}
        {addressMode === 'new' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="shipFromName">Name *</Label>
                <Input
                  id="shipFromName"
                  value={shipFrom.name || ''}
                  onChange={(e) => setShipFrom({ ...shipFrom, name: e.target.value })}
                  placeholder="Your name or company"
                  className={shipFromErrors.name ? 'border-destructive' : ''}
                />
                {shipFromErrors.name && (
                  <p className="text-xs text-destructive mt-1">{shipFromErrors.name}</p>
                )}
              </div>
              <div>
                <Label htmlFor="shipFromCompany">Company</Label>
                <Input
                  id="shipFromCompany"
                  value={shipFrom.company || ''}
                  onChange={(e) => setShipFrom({ ...shipFrom, company: e.target.value })}
                  placeholder="Company name (optional)"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="shipFromStreet1">Street Address *</Label>
                <Input
                  id="shipFromStreet1"
                  value={shipFrom.street1 || ''}
                  onChange={(e) => setShipFrom({ ...shipFrom, street1: e.target.value })}
                  placeholder="123 Main Street"
                  className={shipFromErrors.street1 ? 'border-destructive' : ''}
                />
                {shipFromErrors.street1 && (
                  <p className="text-xs text-destructive mt-1">{shipFromErrors.street1}</p>
                )}
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="shipFromStreet2">Apt, Suite, etc.</Label>
                <Input
                  id="shipFromStreet2"
                  value={shipFrom.street2 || ''}
                  onChange={(e) => setShipFrom({ ...shipFrom, street2: e.target.value })}
                  placeholder="Apt 4B (optional)"
                />
              </div>
              <div>
                <Label htmlFor="shipFromCity">City *</Label>
                <Input
                  id="shipFromCity"
                  value={shipFrom.city || ''}
                  onChange={(e) => setShipFrom({ ...shipFrom, city: e.target.value })}
                  placeholder="City"
                  className={shipFromErrors.city ? 'border-destructive' : ''}
                />
                {shipFromErrors.city && (
                  <p className="text-xs text-destructive mt-1">{shipFromErrors.city}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="shipFromState">State *</Label>
                  <Input
                    id="shipFromState"
                    value={shipFrom.state || ''}
                    onChange={(e) => setShipFrom({ ...shipFrom, state: e.target.value.toUpperCase() })}
                    placeholder="CA"
                    maxLength={2}
                    className={shipFromErrors.state ? 'border-destructive' : ''}
                  />
                  {shipFromErrors.state && (
                    <p className="text-xs text-destructive mt-1">{shipFromErrors.state}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="shipFromZip">ZIP *</Label>
                  <Input
                    id="shipFromZip"
                    value={shipFrom.zip || ''}
                    onChange={(e) => setShipFrom({ ...shipFrom, zip: e.target.value })}
                    placeholder="12345"
                    className={shipFromErrors.zip ? 'border-destructive' : ''}
                  />
                  {shipFromErrors.zip && (
                    <p className="text-xs text-destructive mt-1">{shipFromErrors.zip}</p>
                  )}
                </div>
              </div>
              <div>
                <Label htmlFor="shipFromPhone">Phone</Label>
                <Input
                  id="shipFromPhone"
                  value={shipFrom.phone || ''}
                  onChange={(e) => setShipFrom({ ...shipFrom, phone: e.target.value })}
                  placeholder="555-123-4567"
                  type="tel"
                />
              </div>
            </div>

            {/* Save Address Option */}
            <div className="p-4 bg-muted/50 rounded-lg space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={saveNewAddress}
                  onCheckedChange={(checked) => setSaveNewAddress(checked as boolean)}
                />
                <span className="text-sm text-foreground">Save this address for future use</span>
              </label>
              
              {saveNewAddress && (
                <div>
                  <Label htmlFor="newAddressLabel">Address Label *</Label>
                  <Input
                    id="newAddressLabel"
                    value={newAddressLabel}
                    onChange={(e) => setNewAddressLabel(e.target.value)}
                    placeholder="e.g., Main Warehouse, Home, Office"
                    className="mt-1"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Order Summary */}
      <div className="card-elevated p-6">
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-primary" />
          Order Summary
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-2 border-b border-border">
            <span className="text-muted-foreground">Labels to Purchase</span>
            <span className="font-medium text-foreground">{selectedCount}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border">
            <span className="text-muted-foreground">Label Format</span>
            <span className="font-medium text-foreground">{labelSize}</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-lg font-semibold text-foreground">Total</span>
            <span className="text-2xl font-bold text-primary">
              ${totalShippingCost.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Label Size Selection */}
      <div className="card-elevated p-6">
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          Label Size
        </h3>

        <RadioGroup
          value={labelSize}
          onValueChange={(value) => setLabelSize(value as LabelSize)}
          className="grid grid-cols-2 gap-4"
        >
          <Label
            htmlFor="label-4x6"
            className={cn(
              'flex flex-col items-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all',
              labelSize === '4x6'
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/50'
            )}
          >
            <RadioGroupItem value="4x6" id="label-4x6" className="sr-only" />
            <div className="w-12 h-16 border-2 border-dashed border-current rounded" />
            <span className="font-medium">4×6 inches</span>
            <span className="text-xs text-muted-foreground">Thermal printers</span>
          </Label>

          <Label
            htmlFor="label-a4"
            className={cn(
              'flex flex-col items-center gap-2 p-4 rounded-xl border-2 cursor-pointer transition-all',
              labelSize === 'A4'
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/50'
            )}
          >
            <RadioGroupItem value="A4" id="label-a4" className="sr-only" />
            <div className="w-10 h-14 border-2 border-dashed border-current rounded" />
            <span className="font-medium">A4 Sheet</span>
            <span className="text-xs text-muted-foreground">Standard printers</span>
          </Label>
        </RadioGroup>
      </div>

      {/* Terms */}
      <div className="card-elevated p-6">
        <label className="flex items-start gap-3 cursor-pointer">
          <Checkbox
            checked={termsAccepted}
            onCheckedChange={(checked) => setTermsAccepted(checked as boolean)}
            className="mt-0.5"
          />
          <div className="text-sm">
            <p className="text-foreground">
              I agree to the{' '}
              <a href="#" className="text-primary hover:underline">
                Terms of Service
              </a>{' '}
              and{' '}
              <a href="#" className="text-primary hover:underline">
                Shipping Policies
              </a>
              .
            </p>
            <p className="text-muted-foreground mt-1">
              You will be charged ${totalShippingCost.toFixed(2)} from your account balance.
            </p>
          </div>
        </label>
      </div>

      {/* Purchase Button */}
      <Button
        onClick={handlePurchase}
        disabled={
          !termsAccepted || 
          isPurchasing || 
          isLoading || 
          (addressMode === 'saved' && !selectedAddressId) ||
          (addressMode === 'new' && saveNewAddress && !newAddressLabel.trim())
        }
        className="w-full btn-primary py-6 text-lg"
      >
        {isPurchasing ? (
          <>
            <span className="animate-spin mr-2">◌</span>
            Processing...
          </>
        ) : (
          <>
            Purchase {selectedCount} Labels — ${totalShippingCost.toFixed(2)}
          </>
        )}
      </Button>
    </motion.div>
  );
}
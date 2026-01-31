 import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BatchRow } from '@/types/shipping';
import { useShippingStore } from '@/store/shippingStore';
import { batchApi } from '@/lib/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const addressSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  company: z.string().max(100).optional(),
  street1: z.string().min(1, 'Street is required').max(200),
  street2: z.string().max(200).optional(),
  city: z.string().min(1, 'City is required').max(100),
  state: z.string().min(1, 'State is required').max(50),
  zip: z.string().min(1, 'ZIP is required').max(20),
  country: z.string().min(1, 'Country is required').max(50),
  phone: z.string().max(30).optional(),
  email: z.string().email('Invalid email').max(255).optional().or(z.literal('')),
});

const packageSchema = z.object({
  weight: z.coerce.number().min(0.1, 'Weight must be greater than 0').max(10000),
  length: z.coerce.number().min(0).max(100).optional(),
  width: z.coerce.number().min(0).max(100).optional(),
  height: z.coerce.number().min(0).max(100).optional(),
});

const formSchema = z.object({
  recipient: addressSchema,
  package: packageSchema,
});

type FormData = z.infer<typeof formSchema>;

interface EditRowModalProps {
  row: BatchRow | null;
  open: boolean;
  onClose: () => void;
}

export function EditRowModal({ row, open, onClose }: EditRowModalProps) {
  const { batch, updateBatchRow, setLoading, isLoading } = useShippingStore();
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      recipient: {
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
      },
      package: {
        weight: 0,
        length: 0,
        width: 0,
        height: 0,
      },
    },
  });

  // Reset form when row changes
  useEffect(() => {
    if (row) {
      form.reset({
        recipient: {
          name: row.recipient.name || '',
          company: row.recipient.company || '',
          street1: row.recipient.street1 || '',
          street2: row.recipient.street2 || '',
          city: row.recipient.city || '',
          state: row.recipient.state || '',
          zip: row.recipient.zip || '',
          country: row.recipient.country || 'US',
          phone: row.recipient.phone || '',
          email: row.recipient.email || '',
        },
        package: {
          weight: row.package.weight || 0,
          length: row.package.length || 0,
          width: row.package.width || 0,
          height: row.package.height || 0,
        },
      });
    }
  }, [row, form]);

  const onSubmit = async (data: FormData) => {
    if (!batch || !row) return;

    setLoading(true);
    try {
      const updatedRow = await batchApi.updateRow(batch.id, row.id, {
        recipient: {
          name: data.recipient.name,
          company: data.recipient.company || '',
          street1: data.recipient.street1,
          street2: data.recipient.street2 || '',
          city: data.recipient.city,
          state: data.recipient.state.toUpperCase(),
          zip: data.recipient.zip,
          country: data.recipient.country,
          phone: data.recipient.phone || '',
          email: data.recipient.email || '',
        },
        package: {
          weight: data.package.weight,
          length: data.package.length || 0,
          width: data.package.width || 0,
          height: data.package.height || 0,
        },
      });
      
      updateBatchRow(updatedRow);
      toast({
        title: 'Row updated',
        description: 'Changes saved successfully.',
      });
      onClose();
    } catch (error) {
      toast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Failed to update row.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!row) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Order {row.orderNumber}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs defaultValue="address">
              <TabsList className="w-full">
                <TabsTrigger value="address" className="flex-1">Address</TabsTrigger>
                <TabsTrigger value="package" className="flex-1">Package</TabsTrigger>
              </TabsList>

              <TabsContent value="address" className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="recipient.name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name *</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recipient.company"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="recipient.street1"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Street Address *</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="recipient.street2"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Apt, Suite, etc.</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="recipient.city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City *</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recipient.state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State *</FormLabel>
                        <FormControl>
                          <Input {...field} maxLength={2} onChange={(e) => field.onChange(e.target.value.toUpperCase())} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recipient.zip"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ZIP *</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="recipient.country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country *</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="recipient.phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input {...field} type="tel" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="recipient.email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input {...field} type="email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>

              <TabsContent value="package" className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="package.weight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weight (oz) *</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" step="0.1" min="0.1" />
                      </FormControl>
                      <FormMessage />
                      <p className="text-xs text-muted-foreground">
                        {field.value ? `${(Number(field.value) / 16).toFixed(2)} lbs` : ''}
                      </p>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="package.length"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Length (in)</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0.1" min="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="package.width"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Width (in)</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0.1" min="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="package.height"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Height (in)</FormLabel>
                        <FormControl>
                          <Input {...field} type="number" step="0.1" min="0" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="text-sm font-medium mb-2">Shipping Eligibility</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Ground shipping: packages under 16 oz (1 lb)</li>
                    <li>• Priority shipping: packages up to 1120 oz (70 lbs)</li>
                  </ul>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading} className="btn-primary">
                {isLoading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
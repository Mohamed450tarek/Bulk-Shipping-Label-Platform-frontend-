 import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, AlertCircle, CheckCircle, AlertTriangle, Download, X } from 'lucide-react';
import { useShippingStore } from '@/store/shippingStore';
import { batchApi, addressApi, getTemplateDownloadUrl } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function UploadStep() {
  const { setBatch, setLoading, isLoading, batch, updateCanProceed, updateBatchValidation } = useShippingStore();
  const { toast } = useToast();
  
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, []);

  const handleFileSelect = (file: File) => {
    if (!file.name.endsWith('.csv')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a CSV file.',
        variant: 'destructive',
      });
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setUploadProgress(0);

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + 10;
      });
    }, 200);

    try {
      // Step 1: Upload CSV
      const response = await batchApi.upload(selectedFile);
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      setBatch(response.batch);
      
      toast({
        title: 'Upload successful',
        description: `${response.batch.validationSummary.total} rows imported.`,
      });

      // Step 2: Validate addresses
      setIsValidating(true);
      try {
        const validationResult = await addressApi.validateBatch(response.batch.id);
        
        // Update batch with validation results
        updateBatchValidation({
          valid: validationResult.valid,
          warnings: validationResult.warning,
          errors: validationResult.invalid,
        });

        // Refresh batch data to get updated row statuses
        const updatedBatch = await batchApi.getBatch(response.batch.id);
        setBatch(updatedBatch);

        toast({
          title: 'Validation complete',
          description: `${validationResult.valid} valid, ${validationResult.warning} warnings, ${validationResult.invalid} errors.`,
        });
      } catch (validationError) {
        console.error('Validation error:', validationError);
        toast({
          title: 'Validation warning',
          description: 'Address validation completed with some issues. You can still proceed.',
          variant: 'default',
        });
      } finally {
        setIsValidating(false);
      }

      updateCanProceed();
    } catch (error) {
      clearInterval(progressInterval);
      setUploadProgress(0);
      toast({
        title: 'Upload failed',
        description: error instanceof Error ? error.message : 'An error occurred during upload.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-2xl mx-auto space-y-6"
    >
      {/* Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative border-2 border-dashed rounded-xl p-12 text-center transition-all duration-200 cursor-pointer',
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-border hover:border-primary/50 hover:bg-muted/50',
          (isLoading || isValidating) && 'pointer-events-none opacity-60'
        )}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
          className="hidden"
        />
        
        <motion.div
          animate={{ scale: isDragging ? 1.05 : 1 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
            <Upload className="w-8 h-8 text-primary" />
          </div>
          
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Drop your CSV file here
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            or click to browse from your computer
          </p>
          
          <p className="text-xs text-muted-foreground">
            Supports CSV files with columns: recipient.name, recipient.street1, recipient.city, recipient.state, recipient.zip, weight.lbs, weight.oz
          </p>
        </motion.div>
      </div>

      {/* Selected File */}
      <AnimatePresence>
        {selectedFile && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="card-elevated p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              
              {!isLoading && !isValidating && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    clearFile();
                  }}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              )}
            </div>

            {(isLoading || isValidating) && (
              <div className="space-y-2">
                <Progress value={isValidating ? 100 : uploadProgress} className="h-2" />
                <p className="text-xs text-muted-foreground text-center">
                  {isValidating ? 'Validating addresses...' : `Uploading... ${uploadProgress}%`}
                </p>
              </div>
            )}

            {!isLoading && !isValidating && !batch && (
              <Button
                onClick={handleUpload}
                className="w-full btn-primary"
              >
                Upload and Validate
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Validation Summary */}
      <AnimatePresence>
        {batch && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-elevated p-6 space-y-4"
          >
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-accent" />
              Validation Complete
            </h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-muted rounded-lg">
                <p className="text-2xl font-bold text-foreground">{batch.validationSummary.total}</p>
                <p className="text-xs text-muted-foreground">Total Rows</p>
              </div>
              <div className="text-center p-3 bg-success/10 rounded-lg">
                <p className="text-2xl font-bold text-success">{batch.validationSummary.valid}</p>
                <p className="text-xs text-muted-foreground">Valid</p>
              </div>
              <div className="text-center p-3 bg-warning/10 rounded-lg">
                <p className="text-2xl font-bold text-warning-foreground">{batch.validationSummary.warnings}</p>
                <p className="text-xs text-muted-foreground">Warnings</p>
              </div>
              <div className="text-center p-3 bg-destructive/10 rounded-lg">
                <p className="text-2xl font-bold text-destructive">{batch.validationSummary.errors}</p>
                <p className="text-xs text-muted-foreground">Errors</p>
              </div>
            </div>

            {batch.validationSummary.warnings > 0 && (
              <div className="flex items-start gap-2 p-3 bg-warning/10 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-warning-foreground shrink-0 mt-0.5" />
                <p className="text-sm text-warning-foreground">
                  Some rows have warnings. You can proceed, but we recommend reviewing them.
                </p>
              </div>
            )}

            {batch.validationSummary.errors > 0 && (
              <div className="flex items-start gap-2 p-3 bg-destructive/10 rounded-lg">
                <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">
                  {batch.validationSummary.errors} rows have errors and will be excluded from shipping.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Template Download */}
      <div className="text-center">
        <a
          href={getTemplateDownloadUrl()}
          className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
          download
        >
          <Download className="w-4 h-4" />
          Download CSV template
        </a>
      </div>
    </motion.div>
  );
}
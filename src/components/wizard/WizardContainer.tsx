import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, AlertTriangle } from 'lucide-react';
import { useShippingStore } from '@/store/shippingStore';
import { StepIndicator } from './StepIndicator';
import { UploadStep } from './steps/UploadStep';
import { ReviewStep } from './steps/ReviewStep';
import { ShippingStep } from './steps/ShippingStep';
import { PurchaseStep } from './steps/PurchaseStep';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { WizardStep } from '@/types/shipping';

const stepComponents: Record<WizardStep, React.ComponentType> = {
  1: UploadStep,
  2: ReviewStep,
  3: ShippingStep,
  4: PurchaseStep,
};

const stepTitles: Record<WizardStep, string> = {
  1: 'Upload CSV File',
  2: 'Review & Edit Orders',
  3: 'Select Shipping Options',
  4: 'Confirm & Purchase',
};

export function WizardContainer() {
  const { currentStep, canProceed, nextStep, prevStep, setStep, isLoading, purchaseResult } = useShippingStore();
  const [showBackWarning, setShowBackWarning] = useState(false);

  const CurrentStepComponent = stepComponents[currentStep];
  const isComplete = purchaseResult?.success;

  const handleBack = () => {
    if (currentStep === 2 || currentStep === 3) {
      setShowBackWarning(true);
    } else {
      prevStep();
    }
  };

  const confirmBack = () => {
    setShowBackWarning(false);
    prevStep();
  };

  const handleStepClick = (step: WizardStep) => {
    if (step < currentStep) {
      if (currentStep === 2 || currentStep === 3) {
        setShowBackWarning(true);
      } else {
        setStep(step);
      }
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Step Indicator */}
      {!isComplete && (
        <div className="border-b border-border bg-card/50">
          <StepIndicator currentStep={currentStep} onStepClick={handleStepClick} />
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-auto py-8 px-4 lg:px-8">
        <div className="max-w-5xl mx-auto">
          {!isComplete && (
            <motion.h2
              key={currentStep}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl font-bold text-foreground mb-6"
            >
              {stepTitles[currentStep]}
            </motion.h2>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <CurrentStepComponent />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Footer Navigation */}
      {!isComplete && (
        <div className="border-t border-border bg-card px-4 lg:px-8 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1 || isLoading}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>

            <div className="flex items-center gap-4">
              {currentStep < 4 && (
                <Button
                  onClick={nextStep}
                  disabled={!canProceed || isLoading}
                  className="btn-primary gap-2"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Back Warning Dialog */}
      <ConfirmDialog
        open={showBackWarning}
        onOpenChange={setShowBackWarning}
        title="Go back?"
        description="Your changes on this step will be preserved, but you may need to revalidate shipping rates if you make changes."
        confirmLabel="Go Back"
        onConfirm={confirmBack}
      />
    </div>
  );
}

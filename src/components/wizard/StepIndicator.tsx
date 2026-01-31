import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WizardStep } from '@/types/shipping';

interface StepIndicatorProps {
  currentStep: WizardStep;
  onStepClick?: (step: WizardStep) => void;
}

const steps = [
  { number: 1 as WizardStep, label: 'Upload CSV', description: 'Import your orders' },
  { number: 2 as WizardStep, label: 'Review & Edit', description: 'Validate addresses' },
  { number: 3 as WizardStep, label: 'Select Shipping', description: 'Choose carriers' },
  { number: 4 as WizardStep, label: 'Purchase', description: 'Confirm & buy' },
];

export function StepIndicator({ currentStep, onStepClick }: StepIndicatorProps) {
  return (
    <div className="w-full py-6 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const isCompleted = step.number < currentStep;
            const isCurrent = step.number === currentStep;
            const isPending = step.number > currentStep;
            const canClick = isCompleted && onStepClick;

            return (
              <div key={step.number} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <motion.button
                    onClick={() => canClick && onStepClick(step.number)}
                    disabled={!canClick}
                    className={cn(
                      'relative w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300',
                      isCompleted && 'wizard-step-completed cursor-pointer hover:scale-105',
                      isCurrent && 'wizard-step-active',
                      isPending && 'wizard-step-pending',
                      !canClick && 'cursor-default'
                    )}
                    whileHover={canClick ? { scale: 1.05 } : undefined}
                    whileTap={canClick ? { scale: 0.95 } : undefined}
                  >
                    {isCompleted ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      step.number
                    )}
                  </motion.button>
                  
                  <div className="mt-2 text-center">
                    <p className={cn(
                      'text-sm font-medium',
                      isCurrent ? 'text-foreground' : 'text-muted-foreground'
                    )}>
                      {step.label}
                    </p>
                    <p className="text-xs text-muted-foreground hidden sm:block">
                      {step.description}
                    </p>
                  </div>
                </div>

                {index < steps.length - 1 && (
                  <div className="flex-1 mx-4 h-0.5 mt-[-24px]">
                    <div className="h-full bg-border rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-accent"
                        initial={{ width: 0 }}
                        animate={{ width: isCompleted ? '100%' : '0%' }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

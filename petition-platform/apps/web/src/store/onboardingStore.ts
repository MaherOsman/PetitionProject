import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface OnboardingState {
  // Current step (1-5)
  currentStep: number;
  
  // Step completion status
  stepsCompleted: {
    step1: boolean; // Welcome
    step2: boolean; // Account Creation
    step3: boolean; // Personal Info
    step4: boolean; // ID Verification
    step5: boolean; // Preferences
  };
  
  // Form data (temporary storage)
  formData: {
    email?: string;
    firstName?: string;
    lastName?: string;
    dateOfBirth?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    verificationSessionId?: string;
  };
  
  // Actions
  setCurrentStep: (step: number) => void;
  completeStep: (step: number) => void;
  saveFormData: (data: Partial<OnboardingState['formData']>) => void;
  resetOnboarding: () => void;
}

const initialState = {
  currentStep: 1,
  stepsCompleted: {
    step1: false,
    step2: false,
    step3: false,
    step4: false,
    step5: false,
  },
  formData: {},
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      ...initialState,
      
      setCurrentStep: (step) => set({ currentStep: step }),
      
      completeStep: (step) =>
        set((state) => ({
          stepsCompleted: {
            ...state.stepsCompleted,
            [`step${step}`]: true,
          },
          currentStep: step < 5 ? step + 1 : step,
        })),
      
      saveFormData: (data) =>
        set((state) => ({
          formData: { ...state.formData, ...data },
        })),
      
      resetOnboarding: () => set(initialState),
    }),
    {
      name: 'petition-onboarding', // localStorage key
      partialize: (state) => ({
        currentStep: state.currentStep,
        stepsCompleted: state.stepsCompleted,
        formData: state.formData,
      }),
    }
  )
);

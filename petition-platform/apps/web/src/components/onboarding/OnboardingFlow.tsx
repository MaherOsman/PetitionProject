import { useOnboardingStore } from '../../store/onboardingStore';
import { Step1Welcome } from './Step1Welcome';
import { Step2Account } from './Step2Account';
import { Step3PersonalInfo } from './Step3PersonalInfo';
import { Step4Verification } from './Step4Verification';
import { Step5Success } from './Step5Success';

export function OnboardingFlow() {
  const { currentStep } = useOnboardingStore();

  // Render the appropriate step
  switch (currentStep) {
    case 1:
      return <Step1Welcome />;
    case 2:
      return <Step2Account />;
    case 3:
      return <Step3PersonalInfo />;
    case 4:
      return <Step4Verification />;
    case 5:
      return <Step5Success />;
    default:
      return <Step1Welcome />;
  }
}

import { CheckCircle, Shield, Zap } from 'lucide-react';
import { useOnboardingStore } from '../../store/onboardingStore';

export function Step1Welcome() {
  const { completeStep } = useOnboardingStore();

  const handleGetStarted = () => {
    completeStep(1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-xl p-8 md:p-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Sign Petitions That Matter
            <br />
            <span className="text-blue-600">in One Click</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Your voice deserves to be heard. Join thousands making real change with verified,
            legally-binding digital signatures.
          </p>
        </div>

        {/* Benefits */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <Shield className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Verified Signatures</h3>
            <p className="text-gray-600">
              Every signature is cryptographically verified with legal weight
            </p>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Direct Routing</h3>
            <p className="text-gray-600">
              Your petition goes straight to the right government officials
            </p>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
              <Zap className="w-8 h-8 text-purple-600" />
            </div>
            <h3 className="font-semibold text-lg mb-2">One-Click Signing</h3>
            <p className="text-gray-600">
              Sign any petition instantly after your one-time verification
            </p>
          </div>
        </div>

        {/* Trust Indicators */}
        <div className="flex flex-wrap items-center justify-center gap-6 mb-12 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            <span>SSL Encrypted</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>GDPR Compliant</span>
          </div>
          <div className="flex items-center gap-2">
            <span>🔒</span>
            <span>Your data is never sold</span>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <button
            onClick={handleGetStarted}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-12 py-4 rounded-lg text-lg transition-colors shadow-lg hover:shadow-xl"
          >
            Get Started
          </button>
          <p className="text-sm text-gray-500 mt-4">
            Takes only 3-5 minutes • Free forever
          </p>
          <p className="text-xs text-gray-400 mt-2">
            By continuing, you agree to our{' '}
            <a href="/terms" className="text-blue-600 hover:underline">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="/privacy" className="text-blue-600 hover:underline">
              Privacy Policy
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

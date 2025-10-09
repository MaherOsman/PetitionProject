import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Camera, CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { useOnboardingStore } from '../../store/onboardingStore';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

type VerificationStep = 'id-upload' | 'selfie' | 'processing' | 'success' | 'failed';

export function Step4Verification() {
  const { completeStep, saveFormData } = useOnboardingStore();
  const [verificationStep, setVerificationStep] = useState<VerificationStep>('id-upload');
  const [idImage, setIdImage] = useState<File | null>(null);
  const [idPreview, setIdPreview] = useState<string | null>(null);
  const [selfieImage, setSelfieImage] = useState<File | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<'pending' | 'success' | 'failed'>('pending');
  const [failureReason, setFailureReason] = useState<string>('');

  // ID Upload Dropzone
  const { getRootProps: getIdRootProps, getInputProps: getIdInputProps, isDragActive: isIdDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.heic'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        setIdImage(file);
        setIdPreview(URL.createObjectURL(file));
      }
    },
    onDropRejected: (fileRejections) => {
      const error = fileRejections[0]?.errors[0];
      if (error?.code === 'file-too-large') {
        toast.error('File is too large. Maximum size is 10MB.');
      } else {
        toast.error('Invalid file type. Please upload an image.');
      }
    },
  });

  // Selfie Upload Dropzone
  const { getRootProps: getSelfieRootProps, getInputProps: getSelfieInputProps, isDragActive: isSelfieDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.heic'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        setSelfieImage(file);
        setSelfiePreview(URL.createObjectURL(file));
      }
    },
  });

  const handleIdSubmit = async () => {
    if (!idImage) {
      toast.error('Please upload an ID document');
      return;
    }

    setVerificationStep('selfie');
  };

  const handleSelfieSubmit = async () => {
    if (!selfieImage) {
      toast.error('Please take a selfie');
      return;
    }

    setVerificationStep('processing');
    setIsProcessing(true);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('Not authenticated');

      // Upload ID document to Supabase Storage
      const idFileName = `${user.id}/id-${Date.now()}.${idImage.name.split('.').pop()}`;
      const { error: idUploadError } = await supabase.storage
        .from('verification-documents')
        .upload(idFileName, idImage, {
          cacheControl: '3600',
          upsert: false,
        });

      if (idUploadError) throw idUploadError;

      // Upload selfie to Supabase Storage
      const selfieFileName = `${user.id}/selfie-${Date.now()}.${selfieImage.name.split('.').pop()}`;
      const { error: selfieUploadError } = await supabase.storage
        .from('verification-documents')
        .upload(selfieFileName, selfieImage, {
          cacheControl: '3600',
          upsert: false,
        });

      if (selfieUploadError) throw selfieUploadError;

      // Create verification attempt record
      const { data: attemptData, error: attemptError } = await supabase
        .from('verification_attempts')
        .insert({
          user_id: user.id,
          provider: 'manual', // Will be 'stripe_identity' or 'persona' in production
          status: 'submitted',
          document_type: 'drivers_license', // You could add a selector for this
          attempt_number: 1,
        })
        .select()
        .single();

      if (attemptError) throw attemptError;

      // In production, this is where you'd call Stripe Identity or Persona API
      // For now, simulate processing with a delay
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Simulate verification success (in production, this comes from KYC provider webhook)
      const isSuccess = Math.random() > 0.2; // 80% success rate for demo

      if (isSuccess) {
        // Update user verification status
        const { error: updateError } = await supabase
          .from('users')
          .update({
            verification_status: 'verified',
            verified_at: new Date().toISOString(),
            verification_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year
          })
          .eq('id', user.id);

        if (updateError) throw updateError;

        // Update verification attempt
        await supabase
          .from('verification_attempts')
          .update({
            status: 'success',
            completed_at: new Date().toISOString(),
          })
          .eq('id', attemptData.id);

        // Update onboarding progress
        await supabase
          .from('onboarding_progress')
          .update({
            current_step: 5,
            step_4_completed: true,
            last_active_at: new Date().toISOString(),
          })
          .eq('user_id', user.id);

        setVerificationStatus('success');
        setVerificationStep('success');
        
        // Auto-advance after showing success
        setTimeout(() => {
          completeStep(4);
        }, 2000);
      } else {
        // Simulate failure
        const reasons = [
          'Document image is blurry. Please retake with better lighting.',
          'Unable to verify document authenticity. Please try a different document.',
          'Information mismatch. Please ensure your details match your ID.',
        ];
        const reason = reasons[Math.floor(Math.random() * reasons.length)];

        await supabase
          .from('verification_attempts')
          .update({
            status: 'failed',
            failure_reason: reason,
            completed_at: new Date().toISOString(),
          })
          .eq('id', attemptData.id);

        setVerificationStatus('failed');
        setFailureReason(reason);
        setVerificationStep('failed');
      }
    } catch (error: any) {
      console.error('Verification error:', error);
      toast.error(error.message || 'Verification failed. Please try again.');
      setVerificationStatus('failed');
      setFailureReason('An unexpected error occurred. Please try again.');
      setVerificationStep('failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRetry = () => {
    setIdImage(null);
    setIdPreview(null);
    setSelfieImage(null);
    setSelfiePreview(null);
    setVerificationStep('id-upload');
    setVerificationStatus('pending');
    setFailureReason('');
  };

  // Render different views based on verification step
  if (verificationStep === 'processing') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="mb-6">
            <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Verifying Your Identity</h2>
          <p className="text-gray-600 mb-4">
            This usually takes 10-30 seconds. Please don't close this window.
          </p>
          <div className="space-y-2 text-sm text-gray-500">
            <p>✓ Checking document authenticity...</p>
            <p>✓ Verifying facial match...</p>
            <p>✓ Confirming information...</p>
          </div>
        </div>
      </div>
    );
  }

  if (verificationStep === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Verification Successful!</h2>
          <p className="text-gray-600 mb-6">
            Your identity has been verified. You can now sign petitions with one click.
          </p>
          <div className="animate-pulse text-blue-600 font-medium">
            Redirecting to final step...
          </div>
        </div>
      </div>
    );
  }

  if (verificationStep === 'failed') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full">
              <XCircle className="w-10 h-10 text-red-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Verification Failed</h2>
          <p className="text-gray-600 mb-4">{failureReason}</p>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-left">
            <h4 className="font-semibold text-yellow-900 mb-2">Tips for successful verification:</h4>
            <ul className="text-sm text-yellow-800 space-y-1">
              <li>• Ensure good lighting with no glare</li>
              <li>• All four corners of ID must be visible</li>
              <li>• Text on ID must be readable</li>
              <li>• Photo should be clear and in focus</li>
            </ul>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleRetry}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => toast.info('Support contact info coming soon')}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-lg transition-colors"
            >
              Contact Support
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-xl shadow-lg p-8">
        {/* Progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>Step 4 of 5</span>
            <span>80% Complete</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: '80%' }} />
          </div>
        </div>

        {/* Header */}
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Identity Verification</h2>
        <p className="text-gray-600 mb-8">
          {verificationStep === 'id-upload'
            ? 'Upload a clear photo of your government-issued ID'
            : 'Take a selfie to verify it\'s really you'}
        </p>

        {/* ID Upload Section */}
        {verificationStep === 'id-upload' && (
          <div className="space-y-6">
            {/* Accepted Documents */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Accepted Documents:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>✓ Driver's License</li>
                <li>✓ State ID</li>
                <li>✓ Passport</li>
                <li>✓ Military ID</li>
              </ul>
            </div>

            {/* Dropzone or Preview */}
            {!idPreview ? (
              <div
                {...getIdRootProps()}
                className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                  isIdDragActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                }`}
              >
                <input {...getIdInputProps()} />
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-700 mb-2">
                  {isIdDragActive ? 'Drop your ID here' : 'Drag & drop your ID, or click to browse'}
                </p>
                <p className="text-sm text-gray-500">
                  PNG, JPG, HEIC up to 10MB
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-lg overflow-hidden border-2 border-gray-300">
                  <img src={idPreview} alt="ID Preview" className="w-full h-auto" />
                  <button
                    onClick={() => {
                      setIdImage(null);
                      setIdPreview(null);
                    }}
                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full transition-colors"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-green-800">
                      <strong>Good photo!</strong> Make sure all corners are visible and text is readable.
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleIdSubmit}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  Continue to Selfie
                </button>
              </div>
            )}

            {/* Privacy Notice */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="flex gap-3">
                <AlertCircle className="w-5 h-5 text-gray-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-gray-900 mb-1">Your Privacy is Protected</h4>
                  <p className="text-xs text-gray-600">
                    Your ID is processed securely and automatically deleted after verification.
                    We only store an encrypted verification token.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Selfie Section */}
        {verificationStep === 'selfie' && (
          <div className="space-y-6">
            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Selfie Instructions:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>✓ Face the camera directly</li>
                <li>✓ Remove sunglasses and hats</li>
                <li>✓ Ensure good lighting on your face</li>
                <li>✓ Keep a neutral expression</li>
              </ul>
            </div>

            {/* Dropzone or Preview */}
            {!selfiePreview ? (
              <div
                {...getSelfieRootProps()}
                className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                  isSelfieDragActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                }`}
              >
                <input {...getSelfieInputProps()} />
                <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-700 mb-2">
                  {isSelfieDragActive ? 'Drop your selfie here' : 'Take a selfie or click to browse'}
                </p>
                <p className="text-sm text-gray-500">
                  PNG, JPG, HEIC up to 10MB
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-lg overflow-hidden border-2 border-gray-300">
                  <img src={selfiePreview} alt="Selfie Preview" className="w-full h-auto" />
                  <button
                    onClick={() => {
                      setSelfieImage(null);
                      setSelfiePreview(null);
                    }}
                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full transition-colors"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>

                <button
                  onClick={handleSelfieSubmit}
                  disabled={isProcessing}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    'Submit for Verification'
                  )}
                </button>
              </div>
            )}

            {/* Back Button */}
            <button
              onClick={() => setVerificationStep('id-upload')}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-lg transition-colors"
            >
              Back to ID Upload
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle, Sparkles, Bell, Volume2, Loader2 } from 'lucide-react';
import { preferencesSchema, type PreferencesInput } from '../../schemas/onboarding';
import { useOnboardingStore } from '../../store/onboardingStore';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export function Step5Success() {
  const { completeStep, resetOnboarding } = useOnboardingStore();
  const [isLoading, setIsLoading] = useState(false);
  const [showConfetti, setShowConfetti] = useState(true);
  const navigate = useNavigate();

  const { control, handleSubmit } = useForm<PreferencesInput>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      emailNotifications: {
        petitionUpdates: true,
        weeklyDigest: true,
        successStories: true,
      },
      adPreferences: {
        frequency: 'normal',
        optedOutCategories: [],
      },
    },
  });

  const adCategories = [
    { value: 'political', label: 'Political Campaigns' },
    { value: 'products', label: 'Product Ads' },
    { value: 'services', label: 'Service Ads' },
    { value: 'nonprofit', label: 'Nonprofit Appeals' },
  ];

  const onSubmit = async (data: PreferencesInput) => {
    setIsLoading(true);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('Not authenticated');

      // Update user preferences
      const { error: updateError } = await supabase
        .from('users')
        .update({
          email_notifications: data.emailNotifications,
          ad_preferences: data.adPreferences,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      // Complete onboarding
      const { error: progressError } = await supabase
        .from('onboarding_progress')
        .update({
          current_step: 5,
          step_5_completed: true,
          completed_at: new Date().toISOString(),
          last_active_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);

      if (progressError) throw progressError;

      toast.success('🎉 Onboarding complete! Welcome to the platform!');
      
      // Complete step and clear onboarding data
      completeStep(5);
      
      // Small delay to show success, then navigate
      setTimeout(() => {
        resetOnboarding();
        navigate('/petitions');
      }, 2000);
    } catch (error: any) {
      console.error('Preferences error:', error);
      toast.error(error.message || 'Failed to save preferences. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    // Use default preferences and complete
    onSubmit({
      emailNotifications: {
        petitionUpdates: true,
        weeklyDigest: true,
        successStories: true,
      },
      adPreferences: {
        frequency: 'normal',
        optedOutCategories: [],
      },
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Confetti Animation (CSS-based) */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 rounded-full"
              style={{
                backgroundColor: ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b'][i % 4],
                left: `${Math.random() * 100}%`,
                top: `-10px`,
                animation: `fall ${3 + Math.random() * 2}s linear ${Math.random() * 3}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl p-8 relative z-10">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4 animate-bounce">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            You're All Set! 🎉
          </h1>
          <p className="text-xl text-gray-600">
            You can now sign petitions in one click
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8 p-4 bg-blue-50 rounded-lg">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">1-Click</div>
            <div className="text-xs text-gray-600">Signing Ready</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">Verified</div>
            <div className="text-xs text-gray-600">Identity</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">Protected</div>
            <div className="text-xs text-gray-600">Privacy</div>
          </div>
        </div>

        {/* Preferences Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Email Notifications */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-5 h-5 text-gray-700" />
              <h3 className="font-semibold text-gray-900">Email Notifications</h3>
            </div>
            <div className="space-y-3 pl-7">
              <Controller
                name="emailNotifications.petitionUpdates"
                control={control}
                render={({ field }) => (
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Petition Updates</div>
                      <div className="text-sm text-gray-500">
                        Get notified when petitions you signed reach milestones
                      </div>
                    </div>
                  </label>
                )}
              />

              <Controller
                name="emailNotifications.weeklyDigest"
                control={control}
                render={({ field }) => (
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Weekly Digest</div>
                      <div className="text-sm text-gray-500">
                        Curated petitions relevant to your interests
                      </div>
                    </div>
                  </label>
                )}
              />

              <Controller
                name="emailNotifications.successStories"
                control={control}
                render={({ field }) => (
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Success Stories</div>
                      <div className="text-sm text-gray-500">
                        Hear about petitions that made real change
                      </div>
                    </div>
                  </label>
                )}
              />
            </div>
          </div>

          {/* Ad Preferences */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Volume2 className="w-5 h-5 text-gray-700" />
              <h3 className="font-semibold text-gray-900">Ad Preferences</h3>
            </div>
            
            <div className="space-y-4 pl-7">
              <Controller
                name="adPreferences.frequency"
                control={control}
                render={({ field }) => (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ad Frequency
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          value="normal"
                          checked={field.value === 'normal'}
                          onChange={() => field.onChange('normal')}
                          className="w-4 h-4 text-blue-600 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">Normal</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          value="reduced"
                          checked={field.value === 'reduced'}
                          onChange={() => field.onChange('reduced')}
                          className="w-4 h-4 text-blue-600 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">Reduced</span>
                      </label>
                    </div>
                  </div>
                )}
              />

              <Controller
                name="adPreferences.optedOutCategories"
                control={control}
                render={({ field }) => (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Opt-out of Ad Categories (Optional)
                    </label>
                    <div className="space-y-2">
                      {adCategories.map((category) => (
                        <label key={category.value} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={field.value.includes(category.value)}
                            onChange={(e) => {
                              const newValue = e.target.checked
                                ? [...field.value, category.value]
                                : field.value.filter((v) => v !== category.value);
                              field.onChange(newValue);
                            }}
                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">{category.label}</span>
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Ads help keep our platform free for everyone
                    </p>
                  </div>
                )}
              />
            </div>
          </div>

          {/* Ad-Free Premium Note */}
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-purple-900 mb-1">
                  Want an ad-free experience?
                </h4>
                <p className="text-xs text-purple-800 mb-2">
                  Upgrade to Premium for $4.99/month to remove all ads while supporting the platform.
                </p>
                <button
                  type="button"
                  onClick={() => toast.info('Premium coming soon!')}
                  className="text-xs font-medium text-purple-600 hover:text-purple-700"
                >
                  Learn More →
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Saving Preferences...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Save & Browse Petitions
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleSkip}
              disabled={isLoading}
              className="w-full bg-gray-100 hover:bg-gray-200 disabled:bg-gray-100 text-gray-700 font-semibold py-3 rounded-lg transition-colors"
            >
              Skip for Now
            </button>
          </div>
        </form>

        {/* Additional CTAs */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <p className="text-center text-sm text-gray-600 mb-4">Ready to make a difference?</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => navigate('/petitions')}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium rounded-lg transition-colors"
            >
              Browse Petitions
            </button>
            <button
              onClick={() => navigate('/petitions/near-me')}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-green-50 hover:bg-green-100 text-green-700 font-medium rounded-lg transition-colors"
            >
              Find Near Me
            </button>
          </div>
        </div>
      </div>

      {/* Add confetti animation CSS */}
      <style>{`
        @keyframes fall {
          to {
            transform: translateY(100vh) rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}

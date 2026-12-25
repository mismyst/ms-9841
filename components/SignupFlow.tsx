import { useState } from 'react';
import { View } from 'react-native';
import { verifyEmailOTP } from '../lib/auth';
import { supabase } from '../lib/supabase';
import Step1 from './onboarding/Step1';
import Step2 from './onboarding/Step2';
import Step3 from './onboarding/Step3';
import Step5Verified from './onboarding/Step5Verified';
import FlowAlert, { FlowAlertType } from './ui/FlowAlert';

type Step = 1 | 2 | 3 | 'verified';

interface UserData {
  firstName: string;
  lastName: string;
  college: string;
  email: string;
  phone: string;
}

export default function SignupFlow({ 
  onSignupSuccess, 
  onBack 
}: { 
  onSignupSuccess: () => void;
  onBack?: () => void;
}) {
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [flowAlert, setFlowAlert] = useState<{ type: FlowAlertType; title: string; message: string } | null>(null);
  const showAlert = (type: FlowAlertType, title: string, message?: string) =>
    setFlowAlert({ type, title, message: message ?? '' });

  const [userData, setUserData] = useState<UserData>({
    firstName: '',
    lastName: '',
    college: '',
    email: '',
    phone: '',
  });

  const handleStep1Next = (firstName: string, lastName: string) => {
    setUserData((prev) => ({ ...prev, firstName, lastName }));
    setCurrentStep(2);
  };

  const handleStep2Next = async (college: string, email: string, phone: string) => {
    setUserData((prev) => ({ ...prev, college, email, phone }));
    
    try {
      // Send OTP to email using Supabase (email code, not magic link)
      const { error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: undefined, // Disable magic link
        },
      });

      if (error) {
        showAlert('error', 'Error', error.message);
        return;
      }

      showAlert('success', 'Code Sent', 'Verification code sent to your email!');
      setCurrentStep(3);
    } catch (error) {
      showAlert('error', 'Error', 'Failed to send verification code');
      console.error(error);
    }
  };

  const handleStep3Next = async (otp: string) => {
    try {
      // Verify email OTP
      const { data, error } = await verifyEmailOTP(userData.email, otp);
      
      if (error) {
        showAlert('error', 'Invalid Code', error.message || 'Invalid verification code');
        return;
      }

      if (!data.session) {
        showAlert('error', 'Error', 'Verification failed. Please try again.');
        return;
      }

      // Save user profile to database
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: data.session.user.id,
          first_name: userData.firstName,
          last_name: userData.lastName,
          college: userData.college,
          email: userData.email,
          phone: userData.phone,
          updated_at: new Date().toISOString(),
        });

      if (profileError) {
        console.error('Profile update error:', profileError);
        // Continue even if profile update fails
      }

      setCurrentStep('verified');
    } catch (error) {
      showAlert('error', 'Error', 'Failed to verify code');
      console.error(error);
    }
  };

  const handleResendEmailCode = async () => {
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: userData.email,
      });

      if (error) {
        showAlert('error', 'Error', error.message);
      } else {
        showAlert('success', 'Code Sent', 'Verification code sent!');
      }
    } catch (error) {
      showAlert('error', 'Error', 'Failed to resend code');
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Step1
            onNext={handleStep1Next}
            onBack={onBack}
            initialFirstName={userData.firstName}
            initialLastName={userData.lastName}
          />
        );
      case 2:
        return (
          <Step2
            onNext={handleStep2Next}
            onBack={() => setCurrentStep(1)}
            initialCollege={userData.college}
            initialEmail={userData.email}
            initialPhone={userData.phone}
          />
        );
      case 3:
        return (
          <Step3
            onNext={handleStep3Next}
            onBack={() => setCurrentStep(2)}
            email={userData.email}
            onResendCode={handleResendEmailCode}
          />
        );
      case 'verified':
        return (
          <Step5Verified
            onComplete={onSignupSuccess}
          />
        );
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {renderStep()}
      <FlowAlert
        visible={!!flowAlert}
        type={flowAlert?.type ?? 'success'}
        title={flowAlert?.title ?? ''}
        message={flowAlert?.message}
        onDismiss={() => setFlowAlert(null)}
      />
    </View>
  );
}

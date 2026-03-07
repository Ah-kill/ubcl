'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useApp, api } from '@/app/providers';
import { auth } from '@/lib/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';

const OTP_TIMEOUT = 60; // seconds

export default function LoginPage() {
  const { user, login, isLoading } = useApp();
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone'); // phone | otp
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);

  // Firebase reCAPTCHA and confirmation
  const recaptchaVerifierRef = useRef(null);
  const confirmationResultRef = useRef(null);
  const recaptchaContainerRef = useRef(null);

  // Redirect already-logged-in users
  useEffect(() => {
    if (!isLoading && user) {
      router.replace(user.isAdmin ? '/admin' : '/categories');
    }
  }, [user, isLoading, router]);

  // Countdown timer
  useEffect(() => {
    if (timer <= 0) return;
    const id = setTimeout(() => setTimer(t => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timer]);

  const startTimer = useCallback(() => {
    setTimer(OTP_TIMEOUT);
  }, []);

  // Cleanup reCAPTCHA verifier
  const cleanupRecaptcha = useCallback(() => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch (error) {
        // Ignore cleanup errors
      }
      recaptchaVerifierRef.current = null;
    }
  }, []);

  // Initialize reCAPTCHA verifier (only when needed)
  const initializeRecaptcha = useCallback(() => {
    if (recaptchaVerifierRef.current) {
      return recaptchaVerifierRef.current;
    }

    if (typeof window === 'undefined' || !recaptchaContainerRef.current) {
      return null;
    }

    try {
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
        size: 'invisible',
        callback: () => {
          // reCAPTCHA solved
        },
        'expired-callback': () => {
          toast.error('reCAPTCHA expired. Please try again.');
          cleanupRecaptcha();
        }
      });
      return recaptchaVerifierRef.current;
    } catch (error) {
      console.error('reCAPTCHA init error:', error);
      return null;
    }
  }, [cleanupRecaptcha]);

  // Reset reCAPTCHA (for resend OTP or change number)
  const resetRecaptcha = useCallback(() => {
    cleanupRecaptcha();
    // Will be reinitialized on next sendOTP call
  }, [cleanupRecaptcha]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupRecaptcha();
    };
  }, [cleanupRecaptcha]);

  const sendOTP = async () => {
    if (phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    setLoading(true);
    try {
      // Initialize or get existing recaptcha verifier
      const appVerifier = initializeRecaptcha();

      if (!appVerifier) {
        throw new Error('Failed to initialize reCAPTCHA');
      }

      const phoneNumber = `+91${phone}`;

      // Send OTP via Firebase
      const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      confirmationResultRef.current = confirmationResult;

      toast.success('OTP sent to +91 ' + phone);
      setStep('otp');
      setOtp('');
      startTimer();
    } catch (error) {
      console.error('Send OTP error:', error);
      let message = 'Failed to send OTP. Please try again.';

      if (error.code === 'auth/invalid-phone-number') {
        message = 'Invalid phone number format';
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Too many requests. Please try again later.';
      } else if (error.code === 'auth/quota-exceeded') {
        message = 'SMS quota exceeded. Please contact support.';
      } else if (error.code === 'auth/argument-error') {
        message = 'reCAPTCHA initialization failed. Please refresh the page.';
      }

      toast.error(message);

      // Reset reCAPTCHA on error
      resetRecaptcha();
    }
    setLoading(false);
  };

  const verifyOTP = async () => {
    if (otp.length < 6) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }

    if (!confirmationResultRef.current) {
      toast.error('Please request OTP first');
      return;
    }

    setLoading(true);
    try {
      // Verify OTP with Firebase
      const result = await confirmationResultRef.current.confirm(otp);
      const user = result.user;

      // Get Firebase ID token
      const idToken = await user.getIdToken();

      // Verify with backend and get/create user
      const response = await api.post('/auth/verify-otp', {
        idToken,
        phone
      });

      if (response.success) {
        login(response.user, response.token);
        toast.success('Login successful!');
        router.replace(response.user.isAdmin ? '/admin' : '/categories');
      } else {
        toast.error(response.error || 'Login failed. Please try again.');
      }
    } catch (error) {
      console.error('Verify OTP error:', error);
      let message = 'Invalid OTP. Please try again.';

      if (error.code === 'auth/invalid-verification-code') {
        message = 'Invalid OTP. Please check and try again.';
      } else if (error.code === 'auth/code-expired') {
        message = 'OTP expired. Please request a new one.';
      }

      toast.error(message);
    }
    setLoading(false);
  };

  const handleResendOTP = async () => {
    // Reset everything and resend
    setOtp('');
    setTimer(0);
    confirmationResultRef.current = null;
    resetRecaptcha();

    // Resend OTP (will reinitialize recaptcha automatically)
    await sendOTP();
  };

  const handleChangeNumber = () => {
    setStep('phone');
    setOtp('');
    setTimer(0);
    confirmationResultRef.current = null;
    resetRecaptcha();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-yellow-100 p-4">
      {/* Invisible reCAPTCHA container - using ref instead of ID */}
      <div ref={recaptchaContainerRef}></div>

      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <img src="/logo.jpg" alt="UBCL Logo" className="mx-auto w-32 h-auto rounded-lg mb-4" />
          <CardTitle className="text-2xl">UBCL</CardTitle>
          <CardDescription>United Bakers&apos; Co-operative Society Limited</CardDescription>
        </CardHeader>
        <CardContent>
          {step === 'phone' ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="flex gap-2">
                  <div className="flex items-center px-3 bg-muted rounded-md text-sm font-medium">
                    +91
                  </div>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="Enter your phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    onKeyDown={(e) => e.key === 'Enter' && phone.length >= 10 && sendOTP()}
                    className="flex-1 text-base"
                  />
                </div>
              </div>
              <Button
                className="w-full"
                onClick={sendOTP}
                disabled={loading || phone.length < 10}
              >
                {loading ? 'Sending...' : 'Send OTP'}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-center text-sm text-muted-foreground">
                OTP sent to +91 {phone}
              </div>
              <div className="space-y-2">
                <Label htmlFor="otp">Enter OTP</Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  onKeyDown={(e) => e.key === 'Enter' && otp.length >= 6 && verifyOTP()}
                  className="text-center text-2xl tracking-widest"
                />
              </div>
              {timer > 0 && (
                <div className="text-center text-sm text-muted-foreground">
                  OTP expires in <span className="font-semibold text-foreground">{timer}s</span>
                </div>
              )}
              {timer === 0 && step === 'otp' && (
                <div className="text-center text-sm text-destructive">
                  OTP expired
                </div>
              )}
              <Button
                className="w-full"
                onClick={verifyOTP}
                disabled={loading || otp.length < 6}
              >
                {loading ? 'Verifying...' : 'Verify & Login'}
              </Button>
              {timer === 0 && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleResendOTP}
                  disabled={loading}
                >
                  Resend OTP
                </Button>
              )}
              <Button
                variant="ghost"
                className="w-full"
                onClick={handleChangeNumber}
              >
                Change Number
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

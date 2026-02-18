'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useApp, api } from '@/app/providers';
import { auth, RecaptchaVerifier, signInWithPhoneNumber } from '@/lib/firebase';

const OTP_TIMEOUT = 60; // seconds

export default function LoginPage() {
  const { user, login, isLoading } = useApp();
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone'); // phone | otp
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const confirmationResultRef = useRef(null);
  const recaptchaVerifierRef = useRef(null);
  const timerRef = useRef(null);

  // Redirect already-logged-in users
  useEffect(() => {
    if (!isLoading && user) {
      router.replace(user.isAdmin ? '/admin' : '/categories');
    }
  }, [user, isLoading, router]);

  // Countdown timer
  useEffect(() => {
    if (timer > 0) {
      timerRef.current = setTimeout(() => setTimer(t => t - 1), 1000);
      return () => clearTimeout(timerRef.current);
    }
  }, [timer]);

  const startTimer = useCallback(() => {
    setTimer(OTP_TIMEOUT);
  }, []);

  const sendOTP = async () => {
    if (phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }
    setLoading(true);
    try {
      // Always destroy old verifier and create fresh one
      if (recaptchaVerifierRef.current) {
        try { recaptchaVerifierRef.current.clear(); } catch {}
        recaptchaVerifierRef.current = null;
      }
      const container = document.getElementById('recaptcha-container');
      if (container) container.innerHTML = '';

      const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
      recaptchaVerifierRef.current = verifier;

      const fullPhone = '+91' + phone;
      const result = await signInWithPhoneNumber(auth, fullPhone, verifier);
      confirmationResultRef.current = result;
      toast.success('OTP sent to +91 ' + phone);
      setStep('otp');
      setOtp('');
      startTimer();
    } catch (error) {
      console.error('Send OTP error:', error);
      if (error.code === 'auth/too-many-requests') {
        toast.error('Too many attempts. Please try again later.');
      } else if (error.code === 'auth/invalid-phone-number') {
        toast.error('Invalid phone number format');
      } else {
        toast.error('Failed to send OTP. Please try again.');
      }
      // Destroy verifier so next attempt starts clean
      if (recaptchaVerifierRef.current) {
        try { recaptchaVerifierRef.current.clear(); } catch {}
        recaptchaVerifierRef.current = null;
      }
      const container = document.getElementById('recaptcha-container');
      if (container) container.innerHTML = '';
    }
    setLoading(false);
  };

  const verifyOTP = async () => {
    if (!confirmationResultRef.current) {
      toast.error('Please request OTP first');
      setStep('phone');
      return;
    }
    setLoading(true);
    try {
      const result = await confirmationResultRef.current.confirm(otp);
      const idToken = await result.user.getIdToken();

      const response = await api.post('/auth/firebase-verify', { idToken });
      if (response.success) {
        login(response.user, response.token);
        toast.success('Login successful!');
        router.replace(response.user.isAdmin ? '/admin' : '/categories');
      } else {
        toast.error(response.error || 'Login failed');
      }
    } catch (error) {
      console.error('Verify OTP error:', error);
      if (error.code === 'auth/invalid-verification-code') {
        toast.error('Invalid OTP. Please try again.');
      } else if (error.code === 'auth/code-expired') {
        toast.error('OTP expired. Please request a new one.');
        confirmationResultRef.current = null;
        setStep('phone');
        setOtp('');
        setTimer(0);
      } else {
        toast.error('Verification failed. Please try again.');
      }
      // Destroy recaptcha so resend creates a fresh one
      if (recaptchaVerifierRef.current) {
        try { recaptchaVerifierRef.current.clear(); } catch {}
        recaptchaVerifierRef.current = null;
      }
      const container = document.getElementById('recaptcha-container');
      if (container) container.innerHTML = '';
    }
    setLoading(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <img src="/logo.png" alt="SDLM Logo" className="mx-auto w-32 h-auto rounded-lg mb-4" />
          <CardTitle className="text-2xl">SDLM</CardTitle>
          <CardDescription>Sri Dhanalaxmi Marketing</CardDescription>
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
              {timer === 0 ? (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={sendOTP}
                  disabled={loading}
                >
                  Resend OTP
                </Button>
              ) : null}
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => { setStep('phone'); setOtp(''); setTimer(0); }}
              >
                Change Number
              </Button>
            </div>
          )}
          <div id="recaptcha-container" />
        </CardContent>
      </Card>
    </div>
  );
}

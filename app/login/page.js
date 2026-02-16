'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useApp, api } from '@/app/providers';

export default function LoginPage() {
  const { user, login, isLoading } = useApp();
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone'); // phone | otp
  const [loading, setLoading] = useState(false);

  // Redirect already-logged-in users
  useEffect(() => {
    if (!isLoading && user) {
      router.replace(user.isAdmin ? '/admin' : '/categories');
    }
  }, [user, isLoading, router]);

  const sendOTP = async () => {
    if (phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }
    setLoading(true);
    try {
      const result = await api.post('/auth/send-otp', { phone });
      if (result.success) {
        toast.success('OTP sent! (Demo: 123456)');
        setStep('otp');
      } else {
        toast.error(result.error || 'Failed to send OTP');
      }
    } catch {
      toast.error('Failed to send OTP');
    }
    setLoading(false);
  };

  const verifyOTP = async () => {
    setLoading(true);
    try {
      const result = await api.post('/auth/verify-otp', { phone, otp });
      if (result.success) {
        login(result.user, result.token);
        toast.success('Login successful!');
        router.replace(result.user.isAdmin ? '/admin' : '/categories');
      } else {
        toast.error(result.error || 'Invalid OTP');
      }
    } catch {
      toast.error('Verification failed');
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
          <img src="/logo.jpeg" alt="SDLM Logo" className="mx-auto w-32 h-auto rounded-lg mb-4" />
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
                    placeholder="Enter your phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    onKeyDown={(e) => e.key === 'Enter' && phone.length >= 10 && sendOTP()}
                    className="flex-1"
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
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  onKeyDown={(e) => e.key === 'Enter' && otp.length >= 6 && verifyOTP()}
                  className="text-center text-2xl tracking-widest"
                />
              </div>
              <Button
                className="w-full"
                onClick={verifyOTP}
                disabled={loading || otp.length < 6}
              >
                {loading ? 'Verifying...' : 'Verify & Login'}
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => { setStep('phone'); setOtp(''); }}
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

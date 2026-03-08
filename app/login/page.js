'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useApp, api } from '@/app/providers';
import { auth } from '@/lib/firebase';
import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from 'firebase/auth';

const UBCL_PHONE = '+91 40 2789 6789';
const UBCL_EMAIL = 'info@unitedbakers.in';

export default function LoginPage() {
  const { user, login, isLoading } = useApp();
  const router = useRouter();

  // 'checking' | 'signin' | 'profile' | 'pending' | 'rejected'
  const [step, setStep] = useState('checking');
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentToken, setCurrentToken] = useState(null);

  // Profile form
  const [profileForm, setProfileForm] = useState({ name: '', storeName: '', address: '', phone: '' });
  const [profileSaving, setProfileSaving] = useState(false);

  // Redirect already-logged-in approved users
  useEffect(() => {
    if (!isLoading && user) {
      router.replace(user.isAdmin ? '/admin' : '/categories');
    }
  }, [user, isLoading, router]);

  // Auto-detect existing Firebase Google session
  useEffect(() => {
    if (isLoading) return;
    if (user) return; // already handled above

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          await silentVerify(idToken);
        } catch {
          setStep('signin');
        }
      } else {
        setStep('signin');
      }
    });
    return () => unsubscribe();
  }, [isLoading, user]);

  const silentVerify = async (idToken) => {
    const response = await api.post('/auth/verify-google', { idToken });
    if (!response.success) {
      setStep('signin');
      return;
    }
    handleUserResponse(response, idToken);
  };

  const handleUserResponse = (response, idToken) => {
    const userData = response.user;
    setCurrentUser(userData);
    setCurrentToken(idToken);

    // Admins always get through
    if (userData.isAdmin) {
      login(userData, idToken);
      router.replace('/admin');
      return;
    }

    // Approved users — check if profile is complete
    if (userData.status === 'approved') {
      if (!userData.name) {
        setProfileForm({
          name: userData.name || '',
          storeName: userData.storeName || '',
          address: userData.address || '',
          phone: userData.phone || '',
        });
        setStep('profile');
        return;
      }
      login(userData, idToken);
      router.replace('/categories');
      return;
    }

    // Rejected
    if (userData.status === 'rejected') {
      setStep('rejected');
      return;
    }

    // Pending — need profile first if no name
    if (!userData.name || response.isNewUser) {
      setProfileForm({
        name: userData.name || '',
        storeName: userData.storeName || '',
        address: userData.address || '',
        phone: userData.phone || '',
      });
      setStep('profile');
      return;
    }

    setStep('pending');
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('email');
      provider.addScope('profile');
      // Just trigger the popup — onAuthStateChanged will fire and handle verify-google
      await signInWithPopup(auth, provider);
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') {
        toast.error('Sign in failed. Please try again.');
      }
      setLoading(false);
    }
    // Do NOT setLoading(false) here — onAuthStateChanged handles the rest
  };

  const handleProfileSave = async () => {
    if (!profileForm.name.trim()) {
      toast.error('Name is required');
      return;
    }
    setProfileSaving(true);
    try {
      const response = await fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentToken}`,
        },
        body: JSON.stringify({
          userId: currentUser.id,
          name: profileForm.name.trim(),
          storeName: profileForm.storeName.trim(),
          address: profileForm.address.trim(),
          phone: profileForm.phone.trim(),
        }),
      });
      const data = await response.json();
      if (!data.success) {
        toast.error(data.error || 'Failed to save profile');
        setProfileSaving(false);
        return;
      }

      const updatedUser = { ...currentUser, ...data.user };
      setCurrentUser(updatedUser);
      toast.success('Profile saved!');

      if (updatedUser.isAdmin) {
        login(updatedUser, currentToken);
        router.replace('/admin');
      } else if (updatedUser.status === 'approved') {
        login(updatedUser, currentToken);
        router.replace('/categories');
      } else if (updatedUser.status === 'rejected') {
        setStep('rejected');
      } else {
        setStep('pending');
      }
    } catch {
      toast.error('Failed to save profile. Please try again.');
    }
    setProfileSaving(false);
  };

  const handleCheckStatus = async () => {
    if (!currentToken) {
      // Re-trigger Google sign-in
      setStep('signin');
      return;
    }
    setLoading(true);
    try {
      const response = await api.post('/auth/verify-google', { idToken: currentToken });
      if (response.success) {
        handleUserResponse(response, currentToken);
      }
    } catch {
      toast.error('Failed to check status');
    }
    setLoading(false);
  };

  if (isLoading || step === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-yellow-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <img src="/logo.jpg" alt="UBCL Logo" className="mx-auto w-32 h-auto rounded-lg mb-4" />
          <CardTitle className="text-2xl">UBCL</CardTitle>
          <CardDescription>United Bakers&apos; Co-operative Society Limited</CardDescription>
        </CardHeader>
        <CardContent>

          {/* Sign In */}
          {step === 'signin' && (
            <div className="space-y-4">
              <p className="text-sm text-center text-muted-foreground">
                Sign in with your Google account to access the UBCL ordering portal.
              </p>
              <Button
                className="w-full flex items-center gap-3 h-12"
                onClick={handleGoogleSignIn}
                disabled={loading}
                variant="outline"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                )}
                {loading ? 'Signing in…' : 'Sign in with Google'}
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                New members require admin approval before placing orders.
              </p>
            </div>
          )}

          {/* Profile Form */}
          {step === 'profile' && (
            <div className="space-y-4">
              <div className="text-center mb-2">
                <p className="text-sm font-medium">Welcome! Please complete your profile.</p>
                <p className="text-xs text-muted-foreground mt-1">{currentUser?.email}</p>
              </div>
              <div className="space-y-2">
                <Label>Full Name <span className="text-destructive">*</span></Label>
                <Input
                  placeholder="Your full name"
                  value={profileForm.name}
                  onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Store / Business Name</Label>
                <Input
                  placeholder="Your bakery or store name"
                  value={profileForm.storeName}
                  onChange={e => setProfileForm(p => ({ ...p, storeName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={profileForm.phone}
                  onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Delivery Address</Label>
                <Input
                  placeholder="Shop address for delivery"
                  value={profileForm.address}
                  onChange={e => setProfileForm(p => ({ ...p, address: e.target.value }))}
                />
              </div>
              <Button className="w-full" onClick={handleProfileSave} disabled={profileSaving}>
                {profileSaving ? 'Saving…' : 'Submit'}
              </Button>
            </div>
          )}

          {/* Pending Approval */}
          {step === 'pending' && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-8 h-8 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-lg">Awaiting Approval</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Your registration is pending review by the UBCL admin. You will be able to place orders once approved.
                </p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-left space-y-1">
                <p className="font-medium text-amber-900">Contact UBCL Office</p>
                <p className="text-amber-800">Phone: {UBCL_PHONE}</p>
                <p className="text-amber-800">Email: {UBCL_EMAIL}</p>
              </div>
              <Button variant="outline" className="w-full" onClick={handleCheckStatus} disabled={loading}>
                {loading ? 'Checking…' : 'Check Approval Status'}
              </Button>
            </div>
          )}

          {/* Rejected */}
          {step === 'rejected' && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-lg">Access Not Granted</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  You are currently not allowed to order from the customer portal.
                </p>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-left space-y-1">
                <p className="font-medium text-red-900">Please reach out to the UBCL Office</p>
                <p className="text-red-800">Phone: {UBCL_PHONE}</p>
                <p className="text-red-800">Email: {UBCL_EMAIL}</p>
              </div>
              <Button variant="outline" className="w-full" onClick={() => setStep('signin')}>
                Try a different account
              </Button>
            </div>
          )}

        </CardContent>
      </Card>
    </div>
  );
}

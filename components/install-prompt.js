'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X, Download, Share } from 'lucide-react';
import { useApp } from '@/app/providers';

export default function InstallPrompt() {
  const { installPrompt, triggerInstall, isIOS } = useApp();
  const [visible, setVisible] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true); // assume installed until we check

  useEffect(() => {
    // Check if already running as installed PWA
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      !!window.navigator.standalone;
    setIsStandalone(standalone);
    if (standalone) return;

    // Only show on mobile devices
    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!isMobile) return;

    // Respect 30-day dismiss cooldown
    const dismissed = localStorage.getItem('pwa_prompt_dismissed');
    if (dismissed && Date.now() - parseInt(dismissed, 10) < 30 * 24 * 60 * 60 * 1000) return;

    // Delay 3 seconds so it doesn't interrupt page load
    const timer = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  // On Android, wait for the browser's beforeinstallprompt to fire
  // (we need it to be available to actually trigger installation)
  const canShow = !isStandalone && visible && (isIOS || installPrompt);
  if (!canShow) return null;

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem('pwa_prompt_dismissed', Date.now().toString());
  };

  const install = async () => {
    await triggerInstall();
    dismiss();
  };

  // iOS — no programmatic install; show manual guide instead
  if (isIOS) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-[9999] safe-bottom">
        <div className="mx-4 mb-4 bg-white rounded-2xl shadow-2xl border overflow-hidden">
          <div className="flex items-start gap-3 p-4">
            <img src="/logo.jpg" alt="UBCL" className="w-14 h-14 rounded-xl object-contain border shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm">Install UBCL App</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Tap the{' '}
                <span className="inline-flex items-center gap-0.5 bg-muted px-1 rounded font-medium">
                  <Share className="w-3 h-3" /> Share
                </span>{' '}
                button below, then tap{' '}
                <span className="font-medium">"Add to Home Screen"</span>
              </p>
            </div>
            <button onClick={dismiss} className="p-1 rounded-full hover:bg-muted shrink-0">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
          {/* Arrow pointing down to Safari's share button */}
          <div className="bg-muted/50 px-4 py-2 flex items-center gap-2 text-xs text-muted-foreground">
            <div className="flex-1 h-px bg-border" />
            <span>Tap Share ↓ then "Add to Home Screen"</span>
            <div className="flex-1 h-px bg-border" />
          </div>
        </div>
      </div>
    );
  }

  // Android / Chrome — native install prompt
  return (
    <div className="fixed bottom-0 left-0 right-0 z-[9999]">
      <div className="mx-4 mb-4 bg-white rounded-2xl shadow-2xl border overflow-hidden">
        <div className="flex items-center gap-3 p-4">
          <img src="/logo.jpg" alt="UBCL" className="w-14 h-14 rounded-xl object-contain border shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm">Install UBCL App</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Add to home screen for faster access
            </p>
          </div>
          <button onClick={dismiss} className="p-1 rounded-full hover:bg-muted shrink-0 self-start">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        <div className="flex gap-2 px-4 pb-4">
          <Button variant="outline" size="sm" className="flex-1" onClick={dismiss}>
            Not now
          </Button>
          <Button size="sm" className="flex-1" onClick={install}>
            <Download className="w-4 h-4 mr-2" /> Install
          </Button>
        </div>
      </div>
    </div>
  );
}

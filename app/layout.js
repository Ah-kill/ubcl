import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { AppProvider } from './providers';
import ServiceWorkerRegister from './sw-register';

export const metadata = {
  title: 'UBCL - United Bakers\' Co-operative Society Limited',
  description: 'B2B ordering platform for UBCL member bakeries — Hyderabad',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'UBCL',
  },
  icons: {
    apple: '/logo.jpg',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#AA7418',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-icon" href="/logo.jpg" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className="min-h-screen bg-background antialiased">
        <AppProvider>
          {children}
          <Toaster position="top-center" richColors />
        </AppProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

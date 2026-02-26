import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { AppProvider } from './providers';
import ServiceWorkerRegister from './sw-register';

export const metadata = {
  title: 'SDLM - Sri Dhanalaxmi Marketing',
  description: 'B2B ordering platform for businesses',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SDLM',
  },
  icons: {
    apple: '/logo.png',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#4F46E5',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-icon" href="/logo.png" />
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

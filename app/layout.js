import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { AppProvider } from './providers';

export const metadata = {
  title: 'B2B OrderMate - Business Ordering System',
  description: 'Streamlined B2B ordering platform for businesses',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background antialiased">
        <AppProvider>
          {children}
          <Toaster position="top-center" richColors />
        </AppProvider>
      </body>
    </html>
  );
}

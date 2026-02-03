import './globals.css';
import { Toaster } from '@/components/ui/sonner';

export const metadata = {
  title: 'B2B OrderMate - Business Ordering System',
  description: 'Streamlined B2B ordering platform for businesses',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background antialiased">
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}

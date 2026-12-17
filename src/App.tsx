import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { PreferencesProvider } from '@/contexts/PreferencesContext';
import { TooltipProvider } from '@/components/ui/tooltip';
import { router } from '@/routes';

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <ToastProvider>
          <TooltipProvider>
            <RouterProvider router={router} />
          </TooltipProvider>
        </ToastProvider>
      </AuthProvider>
    </PreferencesProvider>
  );
}

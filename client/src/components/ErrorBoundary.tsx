import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<{ error: Error; resetError: () => void }>;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error boundary caught an error:', error, errorInfo);
  }

  resetError = () => {
    this.setState({ hasError: false, error: undefined });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback;
        return <FallbackComponent error={this.state.error!} resetError={this.resetError} />;
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="max-w-md w-full space-y-4">
            <Alert className="border-destructive/50 bg-destructive/10">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-destructive-foreground">
                Something went wrong. The application encountered an unexpected error.
              </AlertDescription>
            </Alert>
            
            <div className="flex gap-2">
              <Button onClick={this.resetError} variant="outline" className="flex-1">
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
              <Button 
                onClick={() => window.location.reload()} 
                variant="default"
                className="flex-1"
              >
                Reload Page
              </Button>
            </div>
            
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="text-sm text-muted-foreground">
                <summary className="cursor-pointer">Error Details (Dev Mode)</summary>
                <pre className="mt-2 whitespace-pre-wrap text-xs">
                  {this.state.error.stack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Clean up any conflicting localStorage data and browser state
function cleanupConflictingStorage() {
  // Remove any Supabase-related keys that might conflict
  const keysToRemove = Object.keys(localStorage).filter(key => 
    key.includes('supabase') || 
    key.includes('sb-') || 
    key.includes('gotrue') ||
    key.includes('auth-token') ||
    key.includes('oauth') ||
    key.includes('google-auth')
  );
  
  keysToRemove.forEach(key => {
    console.log('Removing conflicting localStorage key:', key);
    localStorage.removeItem(key);
  });

  // Also clear sessionStorage
  const sessionKeysToRemove = Object.keys(sessionStorage).filter(key => 
    key.includes('supabase') || 
    key.includes('sb-') || 
    key.includes('gotrue') ||
    key.includes('auth-token') ||
    key.includes('oauth') ||
    key.includes('google-auth')
  );
  
  sessionKeysToRemove.forEach(key => {
    console.log('Removing conflicting sessionStorage key:', key);
    sessionStorage.removeItem(key);
  });
}

// Global error handler for unhandled promise rejections
export function setupGlobalErrorHandlers() {
  // Clean up conflicting storage first
  cleanupConflictingStorage();
  
  // Handle unhandled promise rejections - filter out Supabase-related ones
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    
    // Check if this is a known Supabase/OAuth phantom error
    if (reason && typeof reason === 'object') {
      const reasonStr = JSON.stringify(reason).toLowerCase();
      if (reasonStr.includes('supabase') || 
          reasonStr.includes('gotrue') || 
          reasonStr.includes('oauth') ||
          reasonStr.includes('auth-token')) {
        console.log('Suppressing phantom Supabase error:', reason);
        event.preventDefault();
        return;
      }
    }
    
    // Only log genuine application errors
    console.error('Unhandled promise rejection:', reason);
    event.preventDefault();
  });

  // Handle global errors - filter out phantom ones
  window.addEventListener('error', (event) => {
    const error = event.error;
    if (error && typeof error === 'object') {
      const errorStr = JSON.stringify(error).toLowerCase();
      if (errorStr.includes('supabase') || 
          errorStr.includes('gotrue') || 
          errorStr.includes('oauth')) {
        console.log('Suppressing phantom error:', error);
        return;
      }
    }
    console.error('Global error:', error);
  });
  
  // Override any lingering global Supabase instances
  if (typeof window !== 'undefined') {
    // Safely clear any global Supabase references
    (window as any).supabase = undefined;
    (window as any).SupabaseClient = undefined;
    (window as any).GoTrueClient = undefined;
  }
}
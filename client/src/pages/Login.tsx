import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/hooks/useAuth';
import { Loader2, Settings, Zap } from 'lucide-react';
import decLogo from "@assets/DEC NO BG_1756915140270.png";

export default function Login() {
  const { signIn, signUp } = useAuth();
  const [activeTab, setActiveTab] = useState('signin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [signInForm, setSignInForm] = useState({
    email: '',
    password: ''
  });

  const [signUpForm, setSignUpForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    role: '' as 'coordinator' | 'shop_key' | 'rigging_key' | 'on_set_key' | ''
  });

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    console.log('Login: attempting sign in with', signInForm.email);
    console.log('Login: checking localStorage users:', localStorage.getItem('dec_users'));
    
    const result = await signIn(signInForm.email, signInForm.password);
    console.log('Login: sign in result', result);
    
    if (result.error) {
      console.log('Login: sign in error', result.error);
      setError(typeof result.error === 'string' ? result.error : 'Sign in failed');
    } else {
      console.log('Login: sign in successful');
    }

    setLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (signUpForm.password !== signUpForm.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (!signUpForm.role) {
      setError('Please select a role');
      setLoading(false);
      return;
    }

    const result = await signUp(signUpForm.email, signUpForm.password, {
      name: signUpForm.name,
      role: signUpForm.role
    });
    
    if (result.error) {
      setError(typeof result.error === 'string' ? result.error : 'Sign up failed');
    } else {
      setSuccess('Account created successfully!');
    }

    setLoading(false);
  };

  const roleOptions = [
    { value: 'coordinator', label: 'Coordinator' },
    { value: 'shop_key', label: 'Shop Key' },
    { value: 'rigging_key', label: 'Rigging Key' },
    { value: 'on_set_key', label: 'On-Set Key' }
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4" 
         style={{
           background: 'var(--background)',
           backgroundImage: `
             radial-gradient(circle at 25% 25%, rgba(255, 255, 255, 0.02) 0%, transparent 50%),
             radial-gradient(circle at 75% 75%, rgba(255, 255, 255, 0.03) 0%, transparent 50%),
             radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.01) 0%, transparent 50%)
           `
         }}>
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-12">
          <div className="flex flex-col items-center space-y-6">
            <img 
              src={decLogo} 
              alt="Dynamic Effects Collective" 
              className="h-32 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity duration-300"
            />
            <div>
              <h1 className="title text-3xl font-bold mb-2" 
                  style={{
                    background: 'var(--metallic-text)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}>
                Control Tower
              </h1>
              <p className="text-muted-foreground">SPFX Planning & Coordination</p>
            </div>
          </div>
        </div>

        <Card className="glass-card border-card-border">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-card/50">
              <TabsTrigger value="signin" data-testid="tab-signin" className="data-[state=active]:bg-accent">
                Sign In
              </TabsTrigger>
              <TabsTrigger value="signup" data-testid="tab-signup" className="data-[state=active]:bg-accent">
                Sign Up
              </TabsTrigger>
            </TabsList>

            {error && (
              <Alert className="mb-6 bg-destructive/10 border-destructive/30 backdrop-blur-sm">
                <AlertDescription className="text-destructive-foreground" data-testid="error-message">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="mb-6 bg-success/10 border-success/30 backdrop-blur-sm">
                <AlertDescription className="text-success" data-testid="success-message">
                  {success}
                </AlertDescription>
              </Alert>
            )}

            <TabsContent value="signin">
              <form onSubmit={handleSignIn}>
                <CardHeader className="text-center">
                  <CardTitle className="text-foreground flex items-center justify-center gap-2">
                    <Settings className="w-5 h-5" />
                    Welcome Back
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Sign in to access your production dashboard
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email" className="text-foreground font-medium">Email</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      value={signInForm.email}
                      onChange={(e) => setSignInForm(prev => ({ ...prev, email: e.target.value }))}
                      className="bg-input border-input-border text-foreground placeholder:text-muted-foreground focus:border-ring"
                      placeholder="Enter your email"
                      required
                      data-testid="input-signin-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password" className="text-foreground font-medium">Password</Label>
                    <Input
                      id="signin-password"
                      type="password"
                      value={signInForm.password}
                      onChange={(e) => setSignInForm(prev => ({ ...prev, password: e.target.value }))}
                      className="bg-input border-input-border text-foreground placeholder:text-muted-foreground focus:border-ring"
                      placeholder="Enter your password"
                      required
                      data-testid="input-signin-password"
                    />
                  </div>
                </CardContent>
                <CardFooter>
                  <Button 
                    type="submit" 
                    className="w-full glass-button font-medium" 
                    style={{
                      background: 'var(--primary)',
                      border: '1px solid var(--card-border)'
                    }}
                    disabled={loading}
                    data-testid="button-signin"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Signing In...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 mr-2" />
                        Sign In
                      </>
                    )}
                  </Button>
                </CardFooter>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp}>
                <CardHeader className="text-center">
                  <CardTitle className="text-foreground flex items-center justify-center gap-2">
                    <Zap className="w-5 h-5" />
                    Create Account
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Join your production team
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name" className="text-foreground font-medium">Full Name</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      value={signUpForm.name}
                      onChange={(e) => setSignUpForm(prev => ({ ...prev, name: e.target.value }))}
                      className="bg-input border-input-border text-foreground placeholder:text-muted-foreground focus:border-ring"
                      placeholder="Enter your full name"
                      required
                      data-testid="input-signup-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-foreground font-medium">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      value={signUpForm.email}
                      onChange={(e) => setSignUpForm(prev => ({ ...prev, email: e.target.value }))}
                      className="bg-input border-input-border text-foreground placeholder:text-muted-foreground focus:border-ring"
                      placeholder="Enter your email"
                      required
                      data-testid="input-signup-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-role" className="text-foreground font-medium">Role</Label>
                    <Select 
                      value={signUpForm.role} 
                      onValueChange={(value) => setSignUpForm(prev => ({ ...prev, role: value as any }))}
                    >
                      <SelectTrigger className="bg-input border-input-border text-foreground" data-testid="select-signup-role">
                        <SelectValue placeholder="Select your role" />
                      </SelectTrigger>
                      <SelectContent className="glass-card border-card-border">
                        {roleOptions.map((role) => (
                          <SelectItem key={role.value} value={role.value} data-testid={`option-role-${role.value}`} className="hover:bg-accent">
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-password" className="text-foreground font-medium">Password</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        value={signUpForm.password}
                        onChange={(e) => setSignUpForm(prev => ({ ...prev, password: e.target.value }))}
                        className="bg-input border-input-border text-foreground placeholder:text-muted-foreground focus:border-ring"
                        placeholder="Create a password"
                        required
                        data-testid="input-signup-password"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-confirm-password" className="text-foreground font-medium">Confirm Password</Label>
                      <Input
                        id="signup-confirm-password"
                        type="password"
                        value={signUpForm.confirmPassword}
                        onChange={(e) => setSignUpForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        className="bg-input border-input-border text-foreground placeholder:text-muted-foreground focus:border-ring"
                        placeholder="Confirm your password"
                        required
                        data-testid="input-signup-confirm-password"
                      />
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button 
                    type="submit" 
                    className="w-full glass-button font-medium" 
                    style={{
                      background: 'var(--primary)',
                      border: '1px solid var(--card-border)'
                    }}
                    disabled={loading}
                    data-testid="button-signup"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Creating Account...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 mr-2" />
                        Create Account
                      </>
                    )}
                  </Button>
                </CardFooter>
              </form>
            </TabsContent>
          </Tabs>
        </Card>

        {/* Development Helper Buttons */}
        <div className="text-center mt-6 space-y-2">
          <Button
            variant="ghost" 
            size="sm"
            onClick={() => {
              // Recreate the bruno account for testing
              const users = JSON.parse(localStorage.getItem('dec_users') || '[]');
              const brunoExists = users.find((u: any) => u.email === 'brunolarizza1@gmail.com');
              if (!brunoExists) {
                const newUser = {
                  id: 'blx5m0bcq',
                  email: 'brunolarizza1@gmail.com',
                  password: 'password', // Simple password for testing
                  name: 'bruno',
                  role: 'coordinator'
                };
                users.push(newUser);
                localStorage.setItem('dec_users', JSON.stringify(users));
                console.log('Recreated bruno account with password: password');
              } else {
                console.log('Bruno account already exists');
              }
            }}
            className="text-muted-foreground hover:text-foreground text-xs block w-full"
          >
            Recreate Bruno Account (password: password)
          </Button>
          <Button
            variant="ghost" 
            size="sm"
            onClick={() => {
              localStorage.clear();
              window.location.reload();
            }}
            className="text-muted-foreground hover:text-foreground text-xs"
          >
            Clear All Data & Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}
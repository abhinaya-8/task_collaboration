import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useApp } from '@/context/AppContext';
import { toast } from 'sonner';
import { LogIn, Sparkles } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const { loginBackend, token, isHydrating, selectedRole: storedRole, setSelectedRole } = useApp();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [roleChoice, setRoleChoice] = useState(storedRole || '');

  useEffect(() => {
    if (storedRole && !roleChoice) {
      setRoleChoice(storedRole);
    }
  }, [storedRole]);

  // If already authenticated (and not validating), redirect to main page
  useEffect(() => {
    if (token && !isHydrating) {
      const destination = getDashboardPath(storedRole || roleChoice);
      if (destination) {
        navigate(destination);
      }
    }
  }, [token, isHydrating, storedRole, roleChoice, navigate]);

  const getDashboardPath = (role) => {
    switch (role) {
      case 'owner':
        return '/owner';
      case 'admin':
        return '/admin';
      case 'member':
        return '/member';
      default:
        return null;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      toast.error('Please fill in all fields');
      return;
    }
    if (!roleChoice) {
      toast.error('Please choose a role to continue');
      return;
    }
    loginBackend({ email: formData.email, password: formData.password })
      .then(() => {
        setSelectedRole(roleChoice);
        toast.success('Welcome back! 🎉');
        const destination = getDashboardPath(roleChoice);
        if (destination) {
          navigate(destination);
        }
      })
      .catch((err) => {
        const msg = err?.message?.includes('401') ? 'Invalid credentials' : 'Login failed';
        toast.error(msg);
      });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)'
    }}>
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <Card className="w-full max-w-md glass border-0 shadow-2xl fade-in relative z-10" data-testid="login-card">
        <CardHeader className="space-y-3 text-center">
          <div className="flex justify-center mb-2">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Welcome Back
          </CardTitle>
          <CardDescription className="text-base">
            Sign in to manage your tasks and projects
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="h-11 border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                data-testid="login-email-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="h-11 border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                data-testid="login-password-input"
              />
            </div>
            <div className="space-y-3">
              <Label className="text-sm font-medium">Select Your Role</Label>
              <RadioGroup
                value={roleChoice}
                onValueChange={setRoleChoice}
                className="grid gap-3"
                data-testid="login-role-group"
              >
                {[
                  {
                    value: 'owner',
                    title: 'Project Owner',
                    description: 'Full control: projects, members, settings, and notifications.',
                  },
                  {
                    value: 'admin',
                    title: 'Project Admin',
                    description: 'Manage tasks and members with elevated access (no delete).',
                  },
                  {
                    value: 'member',
                    title: 'Team Member',
                    description: 'Focus on assigned tasks, updates, and collaboration.',
                  },
                ].map((roleOption) => (
                  <label
                    key={roleOption.value}
                    className={`flex items-start gap-3 rounded-2xl border px-4 py-3 transition hover:border-purple-400 hover:bg-purple-50 ${roleChoice === roleOption.value ? 'border-purple-500 bg-purple-50 shadow-inner' : 'border-purple-200 bg-white'}`}
                  >
                    <RadioGroupItem value={roleOption.value} id={`role-${roleOption.value}`} className="mt-1" />
                    <div>
                      <p className="font-semibold text-sm">{roleOption.title}</p>
                      <p className="text-xs text-gray-600">{roleOption.description}</p>
                    </div>
                  </label>
                ))}
              </RadioGroup>
            </div>
            <Button 
              type="submit" 
              className="w-full h-12 text-base font-semibold bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg"
              data-testid="login-submit-button"
            >
              <LogIn className="w-5 h-5 mr-2" />
              Sign In
            </Button>
          </form>
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Don't have an account?{' '}
              <Link to="/signup" className="text-purple-600 hover:text-purple-800 font-semibold" data-testid="signup-link">
                Sign up here
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

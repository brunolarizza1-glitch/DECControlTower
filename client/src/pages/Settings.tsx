import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  User, 
  Settings as SettingsIcon, 
  Bell, 
  Palette, 
  Shield, 
  FileText, 
  Key,
  Save,
  Upload,
  Trash2,
  Edit,
  Copy,
  Archive
} from "lucide-react";
import { ROLE_LABELS } from "@/lib/types";

function ProjectActions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);

  const { data: projects = [] } = useQuery({
    queryKey: ["/api/projects"],
  });

  // Get currently selected project
  const selectedProjectId = localStorage.getItem('selectedProjectId');
  const currentProject = Array.isArray(projects) && selectedProjectId ? 
    projects.find((p: any) => p.id === selectedProjectId) : 
    (Array.isArray(projects) && projects.length > 0 ? projects[0] : null);

  const handleDuplicate = () => {
    if (!currentProject) {
      toast({
        title: "No project selected",
        description: "Please select a project to duplicate",
        variant: "destructive",
      });
      return;
    }
    
    toast({
      title: "Feature coming soon",
      description: "Project duplication will be available in a future update",
    });
    setShowDuplicateDialog(false);
  };

  const handleArchive = () => {
    if (!currentProject) {
      toast({
        title: "No project selected", 
        description: "Please select a project to archive",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Feature coming soon",
      description: "Project archiving will be available in a future update",
    });
    setShowArchiveDialog(false);
  };

  return (
    <div className="space-y-4">
      <h4 className="font-medium">Project Actions</h4>
      <p className="text-sm text-muted-foreground">
        Additional actions for the currently selected project.
      </p>
      
      {currentProject ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <h5 className="font-medium">Current Project: {currentProject.title}</h5>
              <p className="text-sm text-muted-foreground">
                Created {new Date(currentProject.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowDuplicateDialog(true)}
              data-testid="button-duplicate-project"
            >
              <Copy className="w-4 h-4 mr-2" />
              Duplicate as Template
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setShowArchiveDialog(true)}
              data-testid="button-archive-project"
            >
              <Archive className="w-4 h-4 mr-2" />
              Archive Project
            </Button>
          </div>
        </div>
      ) : (
        <div className="border rounded-lg p-4 text-center text-muted-foreground">
          <FileText className="w-8 h-8 mx-auto mb-2" />
          <p>No project selected</p>
        </div>
      )}

      {/* Confirmation dialogs */}
      {showDuplicateDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background border rounded-lg p-6 max-w-md">
            <h3 className="font-semibold mb-2">Duplicate Project</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create a copy of "{currentProject?.title}" as a template for new projects?
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowDuplicateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleDuplicate}>
                Duplicate
              </Button>
            </div>
          </div>
        </div>
      )}

      {showArchiveDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background border rounded-lg p-6 max-w-md">
            <h3 className="font-semibold mb-2">Archive Project</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Archive "{currentProject?.title}"? This will hide it from the main interface but preserve all data.
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowArchiveDialog(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleArchive}>
                Archive
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);

  const { data: projects = [] } = useQuery({
    queryKey: ["/api/projects"],
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      setDeletingProjectId(projectId);
      return await apiRequest(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      toast({
        title: "Project deleted",
        description: "The project has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      // Clear localStorage if the deleted project was selected
      const selectedProjectId = localStorage.getItem('selectedProjectId');
      if (selectedProjectId && !projects.find((p: any) => p.id === selectedProjectId)) {
        localStorage.removeItem('selectedProjectId');
      }
      setDeletingProjectId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete project",
        variant: "destructive",
      });
      setDeletingProjectId(null);
    },
  });

  const handleDeleteProject = async (projectId: string, projectTitle: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${projectTitle}"? This will permanently delete all scenes, gags, and tasks associated with this project. This action cannot be undone.`
    );
    
    if (!confirmed) return;

    deleteProjectMutation.mutate(projectId);
  };

  return (
    <div className="space-y-4">
      <h4 className="font-medium text-destructive">Project Management</h4>
      <p className="text-sm text-muted-foreground">
        As a coordinator, you can permanently delete projects. This will remove all associated data.
      </p>
      
      {Array.isArray(projects) && projects.length > 0 ? (
        <div className="space-y-2">
          {projects.map((project: any) => (
            <div key={project.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <h5 className="font-medium">{project.title}</h5>
                <p className="text-sm text-muted-foreground">
                  Created {new Date(project.createdAt).toLocaleDateString()}
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDeleteProject(project.id, project.title)}
                disabled={deletingProjectId === project.id}
                data-testid={`button-delete-project-${project.id}`}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {deletingProjectId === project.id ? "Deleting..." : "Delete"}
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="border rounded-lg p-4 text-center text-muted-foreground">
          <FileText className="w-8 h-8 mx-auto mb-2" />
          <p>No projects found</p>
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  
  // Profile settings
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [currentRole, setCurrentRole] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  
  // User preferences
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState("system");
  
  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (user) {
      setDisplayName(user.name || "");
      setEmail(user.email || "");
      setCurrentRole(user.role || "");
      setAvatarUrl(user.avatar || "");
    }
    
    // Load user preferences from localStorage
    const savedPrefs = localStorage.getItem('userPreferences');
    if (savedPrefs) {
      const prefs = JSON.parse(savedPrefs);
      setEmailNotifications(prefs.emailNotifications ?? true);
      setPushNotifications(prefs.pushNotifications ?? true);
      setSidebarCollapsed(prefs.sidebarCollapsed ?? false);
      setTheme(prefs.theme ?? "system");
    }
  }, [user]);

  const handleSaveProfile = async () => {
    setSaveLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: displayName,
        }
      });

      if (error) throw error;

      // Force a refresh of the auth state to pick up the new name
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // This will trigger the useAuth hook to re-evaluate the user data
        window.location.reload(); // Simple way to refresh the user data
      }

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setSaveLoading(false);
    }
  };

  const handleSavePreferences = () => {
    const preferences = {
      emailNotifications,
      pushNotifications,
      sidebarCollapsed,
      theme,
    };
    
    localStorage.setItem('userPreferences', JSON.stringify(preferences));
    
    // Apply theme immediately
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      // System theme
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', isDark);
    }
    
    toast({
      title: "Preferences saved",
      description: "Your preferences have been saved successfully.",
    });
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords don't match",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Error",
        description: "Password must be at least 6 characters long",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      toast({
        title: "Password updated",
        description: "Your password has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update password",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Basic file validation
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      toast({
        title: "Error",
        description: "Image must be smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}-${Date.now()}.${fileExt}`;
      
      // Convert file to base64 for storage in user metadata (simpler approach)
      const reader = new FileReader();
      
      const uploadPromise = new Promise((resolve, reject) => {
        reader.onload = (e) => {
          const dataUrl = e.target?.result as string;
          resolve(dataUrl);
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      
      const dataUrl = await uploadPromise as string;

      // Update user profile with avatar data URL
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          avatar_url: dataUrl,
        }
      });

      if (updateError) throw updateError;

      setAvatarUrl(dataUrl);

      toast({
        title: "Avatar updated",
        description: "Your avatar has been updated successfully.",
      });
    } catch (error: any) {
      console.error('Avatar upload error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to upload avatar",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete your account? This action cannot be undone."
    );
    
    if (!confirmed) return;

    try {
      setLoading(true);
      
      // Note: Supabase doesn't have a direct delete user method from client
      // In production, this would typically be handled by an admin function
      toast({
        title: "Account deletion requested",
        description: "Please contact support to complete account deletion.",
        variant: "destructive",
      });
      
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete account",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and preferences</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile" data-testid="tab-profile">
            <User className="w-4 h-4 mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="preferences" data-testid="tab-preferences">
            <SettingsIcon className="w-4 h-4 mr-2" />
            Preferences  
          </TabsTrigger>
          <TabsTrigger value="security" data-testid="tab-security">
            <Shield className="w-4 h-4 mr-2" />
            Security
          </TabsTrigger>
          <TabsTrigger value="data" data-testid="tab-data">
            <FileText className="w-4 h-4 mr-2" />
            Data & Import
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Update your personal information and avatar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar Section */}
              <div className="flex items-center space-x-4">
                <Avatar className="w-20 h-20">
                  <AvatarImage src={avatarUrl} />
                  <AvatarFallback className="text-lg">
                    {displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled={loading} 
                    onClick={() => document.getElementById('avatar-upload')?.click()}
                    data-testid="button-upload-avatar"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Avatar
                  </Button>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                    data-testid="input-avatar-upload"
                  />
                  <p className="text-xs text-muted-foreground">
                    JPG, PNG or GIF. Max 5MB.
                  </p>
                </div>
              </div>

              <Separator />

              {/* Profile Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="display-name">Display Name</Label>
                  <Input
                    id="display-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your display name"
                    data-testid="input-display-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={email}
                    disabled
                    className="bg-muted"
                    data-testid="input-email"
                  />
                  <p className="text-xs text-muted-foreground">
                    Email cannot be changed here. Contact support if needed.
                  </p>
                </div>
              </div>

              {/* Role Information */}
              <div className="space-y-2">
                <Label>Current Role</Label>
                <div className="flex items-center space-x-2">
                  <Badge variant="default" data-testid="badge-current-role">
                    {ROLE_LABELS[currentRole as keyof typeof ROLE_LABELS] || currentRole}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    Contact your team coordinator to change roles
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <Button 
                  onClick={handleSaveProfile} 
                  disabled={saveLoading}
                  data-testid="button-save-profile"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saveLoading ? "Saving..." : "Save Profile"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>User Preferences</CardTitle>
              <CardDescription>
                Customize your experience and interface settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Theme Settings */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Palette className="w-4 h-4" />
                  <Label htmlFor="theme">Theme</Label>
                </div>
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger data-testid="select-theme">
                    <SelectValue placeholder="Select theme" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="system">System</SelectItem>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              {/* Notification Settings */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Bell className="w-4 h-4" />
                  <Label>Notifications</Label>
                </div>
                
                <div className="space-y-3 pl-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="email-notifications" className="font-normal">Email Notifications</Label>
                      <p className="text-sm text-muted-foreground">Receive email updates about project changes</p>
                    </div>
                    <Switch
                      id="email-notifications"
                      checked={emailNotifications}
                      onCheckedChange={setEmailNotifications}
                      data-testid="switch-email-notifications"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="push-notifications" className="font-normal">Push Notifications</Label>
                      <p className="text-sm text-muted-foreground">Receive browser notifications for urgent updates</p>
                    </div>
                    <Switch
                      id="push-notifications"
                      checked={pushNotifications}
                      onCheckedChange={setPushNotifications}
                      data-testid="switch-push-notifications"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Interface Settings */}
              <div className="space-y-4">
                <Label>Interface</Label>
                
                <div className="flex items-center justify-between pl-6">
                  <div>
                    <Label htmlFor="sidebar-collapsed" className="font-normal">Collapsed Sidebar</Label>
                    <p className="text-sm text-muted-foreground">Start with sidebar collapsed by default</p>
                  </div>
                  <Switch
                    id="sidebar-collapsed"
                    checked={sidebarCollapsed}
                    onCheckedChange={setSidebarCollapsed}
                    data-testid="switch-sidebar-collapsed"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSavePreferences} data-testid="button-save-preferences">
                  <Save className="w-4 h-4 mr-2" />
                  Save Preferences
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Password & Security</CardTitle>
              <CardDescription>
                Manage your password and account security
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password">Current Password</Label>
                  <Input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    data-testid="input-current-password"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    data-testid="input-new-password"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm New Password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    data-testid="input-confirm-password"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button 
                  onClick={handleChangePassword} 
                  disabled={loading || !newPassword || !confirmPassword}
                  data-testid="button-change-password"
                >
                  <Key className="w-4 h-4 mr-2" />
                  {loading ? "Updating..." : "Change Password"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                Irreversible actions that will affect your account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Delete Account</h4>
                  <p className="text-sm text-muted-foreground">
                    Permanently delete your account and all associated data
                  </p>
                </div>
                <Button 
                  variant="destructive" 
                  onClick={handleDeleteAccount}
                  disabled={loading}
                  data-testid="button-delete-account"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Account
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data & Import Tab */}
        <TabsContent value="data" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Data Management</CardTitle>
              <CardDescription>
                Manage your import settings and data preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Import Mapping Profiles</h4>
                <p className="text-sm text-muted-foreground">
                  Your saved mapping profiles for importing schedule and script data will appear here.
                  These profiles help automatically map columns from your files to the correct fields.
                </p>
                
                <div className="border rounded-lg p-4 text-center text-muted-foreground">
                  <FileText className="w-8 h-8 mx-auto mb-2" />
                  <p>No mapping profiles saved yet</p>
                  <p className="text-sm">Create profiles when importing files</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Data Export</h4>
                <p className="text-sm text-muted-foreground">
                  Export your personal data and preferences
                </p>
                <Button variant="outline" data-testid="button-export-data">
                  <FileText className="w-4 h-4 mr-2" />
                  Export My Data
                </Button>
              </div>

              {/* Project Management - Only for Coordinators */}
              {currentRole === 'coordinator' && (
                <>
                  <Separator />
                  <ProjectManagement />
                  
                  <Separator />
                  <ProjectActions />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
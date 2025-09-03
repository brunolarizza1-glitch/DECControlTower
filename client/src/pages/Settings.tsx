import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
      const response = await apiRequest(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project deleted",
        description: "The project has been permanently deleted.",
      });
      setDeletingProjectId(null);
    },
    onError: (error) => {
      console.error("Delete project error:", error);
      toast({
        title: "Error",
        description: "Failed to delete project",
        variant: "destructive",
      });
      setDeletingProjectId(null);
    },
  });

  const handleDeleteProject = (projectId: string) => {
    setDeletingProjectId(projectId);
  };

  const confirmDeleteProject = () => {
    if (deletingProjectId) {
      deleteProjectMutation.mutate(deletingProjectId);
    }
  };

  return (
    <div className="space-y-4">
      <h4 className="font-medium">Project Management</h4>
      <p className="text-sm text-muted-foreground">
        Manage and delete projects. Only coordinators can delete projects.
      </p>
      
      <div className="space-y-3">
        {Array.isArray(projects) && projects.length > 0 ? (
          projects.map((project: any) => (
            <div key={project.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <h5 className="font-medium">{project.title}</h5>
                <p className="text-sm text-muted-foreground">
                  Created {new Date(project.createdAt).toLocaleDateString()}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDeleteProject(project.id)}
                disabled={deleteProjectMutation.isPending}
                data-testid={`button-delete-project-${project.id}`}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </div>
          ))
        ) : (
          <div className="border rounded-lg p-4 text-center text-muted-foreground">
            <FileText className="w-8 h-8 mx-auto mb-2" />
            <p>No projects found</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deletingProjectId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background border rounded-lg p-6 max-w-md">
            <h3 className="font-semibold mb-2">Delete Project</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Are you sure you want to delete this project? This action cannot be undone and will permanently remove all scenes, gags, and related data.
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDeletingProjectId(null)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDeleteProject}>
                Delete Project
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Profile state
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [currentRole, setCurrentRole] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  
  // Preferences state
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");
  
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
      // Update local storage with profile changes
      const currentUserData = localStorage.getItem('dec_current_user');
      if (currentUserData) {
        const userData = JSON.parse(currentUserData);
        userData.name = displayName;
        userData.email = email;
        localStorage.setItem('dec_current_user', JSON.stringify(userData));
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

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "Image must be smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      
      // Convert file to base64 for local storage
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

      // Update local user data with avatar
      const currentUserData = localStorage.getItem('dec_current_user');
      if (currentUserData) {
        const userData = JSON.parse(currentUserData);
        userData.avatar = dataUrl;
        localStorage.setItem('dec_current_user', JSON.stringify(userData));
      }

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
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    data-testid="input-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" data-testid="badge-current-role">
                      {ROLE_LABELS[currentRole as keyof typeof ROLE_LABELS] || currentRole}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      Contact admin to change role
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button 
                  onClick={handleSaveProfile} 
                  disabled={saveLoading}
                  data-testid="button-save-profile"
                >
                  {saveLoading ? (
                    <>
                      <div className="w-4 h-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Profile
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Control how you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive updates and alerts via email
                  </p>
                </div>
                <Switch
                  checked={emailNotifications}
                  onCheckedChange={setEmailNotifications}
                  data-testid="switch-email-notifications"
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive browser push notifications
                  </p>
                </div>
                <Switch
                  checked={pushNotifications}
                  onCheckedChange={setPushNotifications}
                  data-testid="switch-push-notifications"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Interface Preferences</CardTitle>
              <CardDescription>
                Customize your interface experience
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Collapsed Sidebar</Label>
                  <p className="text-sm text-muted-foreground">
                    Keep the sidebar collapsed by default
                  </p>
                </div>
                <Switch
                  checked={sidebarCollapsed}
                  onCheckedChange={setSidebarCollapsed}
                  data-testid="switch-sidebar-collapsed"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="theme">Theme</Label>
                <Select value={theme} onValueChange={(value: "light" | "dark" | "system") => setTheme(value)}>
                  <SelectTrigger data-testid="select-theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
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
              <CardTitle>Sign Out</CardTitle>
              <CardDescription>
                Sign out of your account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                variant="outline" 
                onClick={() => {
                  try {
                    signOut();
                    setLocation('/login');
                    toast({
                      title: "Signed out",
                      description: "You have been signed out successfully.",
                    });
                  } catch (error: any) {
                    toast({
                      title: "Error",
                      description: "Failed to sign out",
                      variant: "destructive",
                    });
                  }
                }}
                data-testid="button-sign-out"
              >
                Sign Out
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Update your account password
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
              <div className="flex justify-end">
                <Button 
                  disabled={!currentPassword || !newPassword || newPassword !== confirmPassword}
                  data-testid="button-change-password"
                >
                  <Key className="w-4 h-4 mr-2" />
                  Change Password
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">Danger Zone</CardTitle>
              <CardDescription>
                Irreversible actions that will permanently delete your account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg">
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
                Manage your data import preferences and mapping profiles
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Import Mapping Profiles</h4>
                <p className="text-sm text-muted-foreground">
                  Save and reuse column mapping configurations for faster data imports
                </p>
                
                <div className="border rounded-lg p-4">
                  <div className="flex items-center justify-center py-8 text-muted-foreground">
                    <FileText className="w-8 h-8 mb-2" />
                  </div>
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
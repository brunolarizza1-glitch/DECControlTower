import { useIsMobile } from "@/hooks/use-mobile";
import { Navigation } from "./Navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Upload, Calendar, ChevronDown, Settings, LogOut, UserCog, Folder, Plus, MoreHorizontal } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_LABELS } from "@/lib/types";
import { useLocation } from "wouter";
import { ProjectForm } from "./forms/ProjectForm";
import { UploadScriptWizard } from "./UploadScriptWizard";
import { SimplePDFImport } from "./SimplePDFImport";
import { useState, useEffect } from "react";
import decLogo from "@assets/DEC NO BG_1756915140270.png";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const isMobile = useIsMobile();
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [showImportWizard, setShowImportWizard] = useState(false);
  const [showScriptWizard, setShowScriptWizard] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const { signOut, user: authUser } = useAuth();
  const [, setLocation] = useLocation();

  const { data: apiUser } = useQuery({
    queryKey: ["/api/user"],
  });

  // Use Supabase auth user data instead of API user data for display
  const user = authUser || apiUser;

  const { data: projects } = useQuery({
    queryKey: ["/api/projects"],
  });

  // Set default project when projects load or when selectedProjectId changes
  useEffect(() => {
    if (Array.isArray(projects) && projects.length > 0) {
      // Try to get stored project from localStorage
      const stored = localStorage.getItem('selectedProjectId');
      if (stored && projects.find((p: any) => p.id === stored)) {
        setSelectedProjectId(stored);
      } else {
        // Default to first project and store it
        setSelectedProjectId(projects[0].id);
        localStorage.setItem('selectedProjectId', projects[0].id);
      }
    }
  }, [projects]);

  const currentProject = Array.isArray(projects) && selectedProjectId ? 
    projects.find((p: any) => p.id === selectedProjectId) : 
    (Array.isArray(projects) && projects.length > 0 ? projects[0] : null);

  const handleProjectSelect = (projectId: string) => {
    setSelectedProjectId(projectId);
    localStorage.setItem('selectedProjectId', projectId);
  };

  if (!user) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Left Navigation */}
      {!isMobile && (
        <nav className="desktop-nav w-56 glass-card border-r border-card-border flex-shrink-0">
          <div className="flex flex-col h-full">
            {/* Logo Section */}
            <div className="p-8 border-b border-card-border">
              <div className="flex flex-col items-center text-center space-y-6">
                <img 
                  src={decLogo} 
                  alt="Dynamic Effects Collective" 
                  className="h-32 w-auto object-contain"
                />
                <div>
                  <h1 className="title text-xl font-bold">Control Tower</h1>
                  <p className="text-sm text-muted-foreground mt-1">SPFX Planning</p>
                </div>
              </div>
            </div>

            {/* Navigation Items */}
            <div className="flex-1 px-4 py-6">
              <Navigation />
            </div>

            {/* User Section */}
            <div className="p-4 border-t border-card-border">
              <div className="flex items-center space-x-3">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={(user as any)?.avatar || undefined} />
                  <AvatarFallback>{((user as any)?.name || 'U').split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{(user as any)?.name || 'User'}</p>
                  <p className="text-xs text-muted-foreground">{ROLE_LABELS[(user as any)?.role as keyof typeof ROLE_LABELS] || 'User'}</p>
                </div>
              </div>
            </div>
          </div>
        </nav>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <header className="glass-header px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Project Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" className="flex items-center space-x-2" data-testid="button-project-selector">
                  <Folder className="w-4 h-4" />
                  <span className="font-medium">{currentProject?.title || "Select Project"}</span>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {Array.isArray(projects) ? projects.map((project: any) => (
                  <DropdownMenuItem 
                    key={project.id} 
                    onClick={() => handleProjectSelect(project.id)}
                    className={selectedProjectId === project.id ? "bg-accent" : ""}
                    data-testid={`project-option-${project.id}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span>{project.title}</span>
                      {selectedProjectId === project.id && (
                        <span className="text-xs text-muted-foreground ml-2">Current</span>
                      )}
                    </div>
                  </DropdownMenuItem>
                )) : null}
                
                {Array.isArray(projects) && projects.length > 0 && (
                  <DropdownMenuSeparator />
                )}
                
                <DropdownMenuItem onClick={() => setShowProjectForm(true)} data-testid="button-new-project-dropdown">
                  <Plus className="w-4 h-4 mr-2" />
                  New Project
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Role Badge */}
            <Badge variant="default" data-testid="badge-user-role">
              {ROLE_LABELS[(user as any)?.role as keyof typeof ROLE_LABELS] || 'Unknown'}
            </Badge>
          </div>

          <div className="flex items-center space-x-3">
            {/* Primary CTAs */}
            <Button onClick={() => setShowScriptWizard(true)} data-testid="button-upload-script">
              <Upload className="w-4 h-4 mr-2" />
              Upload Script
            </Button>
            <Button onClick={() => setShowImportWizard(true)} data-testid="button-import-schedule">
              <Calendar className="w-4 h-4 mr-2" />
              Import Schedule
            </Button>
            

            {/* Global Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search scenes, gags..."
                className="pl-10 w-64"
                data-testid="input-global-search"
              />
            </div>

            {/* User Avatar Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full" data-testid="button-user-menu">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={(user as any)?.avatar || undefined} />
                    <AvatarFallback>{((user as any)?.name || 'U').split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="px-4 py-2 border-b border-border">
                  <p className="font-medium" data-testid="text-user-name">{(user as any)?.name}</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-user-email">{(user as any)?.email}</p>
                </div>
                <DropdownMenuItem data-testid="button-settings" onClick={() => setLocation("/settings")}>
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem data-testid="button-sign-out" onClick={async () => {
                  console.log('User clicked sign out');
                  try {
                    await signOut();
                    console.log('SignOut completed, redirecting...');
                  } catch (error) {
                    console.error('Sign out error (but redirecting anyway):', error);
                  }
                  
                  // Force reload to clear any remaining state
                  window.location.reload();
                }}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Main Content */}
        <main className={`flex-1 overflow-auto ${isMobile ? 'main-content' : ''}`}>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      {isMobile && (
        <div className="mobile-nav fixed bottom-0 left-0 right-0 glass-header border-t border-card-border z-40">
          <Navigation />
        </div>
      )}
      
      {/* Forms */}
      <ProjectForm open={showProjectForm} onOpenChange={setShowProjectForm} />
      {currentProject && showImportWizard && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background border rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-semibold">Import Schedule</h3>
                <p className="text-sm text-muted-foreground">Importing to: <span className="font-medium text-foreground">{currentProject.title}</span></p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowImportWizard(false)}>×</Button>
            </div>
            <SimplePDFImport 
              projectId={currentProject.id}
              projectName={currentProject.title}
              onSuccess={() => setShowImportWizard(false)} 
            />
          </div>
        </div>
      )}
      {currentProject && (
        <UploadScriptWizard 
          projectId={currentProject.id} 
          isOpen={showScriptWizard} 
          onClose={() => setShowScriptWizard(false)} 
        />
      )}
    </div>
  );
}

import { useIsMobile } from "@/hooks/use-mobile";
import { Navigation } from "./Navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Upload, Calendar, ChevronDown, Settings, LogOut, UserCog, Folder, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ROLE_LABELS } from "@/lib/types";
import { ProjectForm } from "./forms/ProjectForm";
import { UploadScriptWizard } from "./UploadScriptWizard";
import { ImportScheduleWizard } from "./ImportScheduleWizard";
import { useState } from "react";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const isMobile = useIsMobile();
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [showImportWizard, setShowImportWizard] = useState(false);
  const [showScriptWizard, setShowScriptWizard] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["/api/user"],
  });

  const { data: projects } = useQuery({
    queryKey: ["/api/projects"],
  });

  const currentProject = projects?.[0]; // For MVP, use first project

  if (!user) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop Left Navigation */}
      {!isMobile && (
        <nav className="desktop-nav w-64 bg-card border-r border-border flex-shrink-0">
          <div className="flex flex-col h-full">
            {/* Logo Section */}
            <div className="p-6 border-b border-border">
              <h1 className="text-xl font-bold text-foreground">DEC Control Tower</h1>
              <p className="text-sm text-muted-foreground mt-1">SPFX Planning</p>
            </div>

            {/* Navigation Items */}
            <div className="flex-1 px-4 py-6">
              <Navigation />
            </div>

            {/* User Section */}
            <div className="p-4 border-t border-border">
              <div className="flex items-center space-x-3">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user.avatar || undefined} />
                  <AvatarFallback>{user.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role as keyof typeof ROLE_LABELS]}</p>
                </div>
              </div>
            </div>
          </div>
        </nav>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between">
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
                {projects?.map((project) => (
                  <DropdownMenuItem key={project.id} data-testid={`project-option-${project.id}`}>
                    {project.title}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Role Badge */}
            <Badge variant="default" data-testid="badge-user-role">
              {ROLE_LABELS[user.role as keyof typeof ROLE_LABELS]}
            </Badge>
          </div>

          <div className="flex items-center space-x-4">
            {/* Action Buttons */}
            <Button variant="secondary" onClick={() => setShowScriptWizard(true)} data-testid="button-upload-script">
              <Upload className="w-4 h-4 mr-2" />
              Upload Script
            </Button>
            <Button variant="secondary" onClick={() => setShowImportWizard(true)} data-testid="button-import-schedule">
              <Calendar className="w-4 h-4 mr-2" />
              Import Schedule
            </Button>
            <Button variant="secondary" onClick={() => setShowProjectForm(true)} data-testid="button-add-project">
              <Plus className="w-4 h-4 mr-2" />
              New Project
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
                    <AvatarImage src={user.avatar || undefined} />
                    <AvatarFallback>{user.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="px-4 py-2 border-b border-border">
                  <p className="font-medium" data-testid="text-user-name">{user.name}</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-user-email">{user.email}</p>
                </div>
                <DropdownMenuItem data-testid="button-switch-role">
                  <UserCog className="w-4 h-4 mr-2" />
                  Switch Role
                </DropdownMenuItem>
                <DropdownMenuItem data-testid="button-settings">
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem data-testid="button-sign-out">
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
        <div className="mobile-nav fixed bottom-0 left-0 right-0 bg-card border-t border-border z-40">
          <Navigation />
        </div>
      )}
      
      {/* Forms */}
      <ProjectForm open={showProjectForm} onOpenChange={setShowProjectForm} />
      {currentProject && (
        <ImportScheduleWizard 
          projectId={currentProject.id} 
          isOpen={showImportWizard} 
          onClose={() => setShowImportWizard(false)} 
        />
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

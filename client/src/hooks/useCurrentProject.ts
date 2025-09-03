import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

export function useCurrentProject() {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const { data: projects } = useQuery({
    queryKey: ['/api/projects'],
  });

  // Set default project when projects load - matches Layout.tsx pattern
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

  return {
    selectedProjectId,
    setSelectedProjectId: handleProjectSelect,
    currentProject,
    projects,
  };
}
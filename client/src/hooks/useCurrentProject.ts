import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

export function useCurrentProject() {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const { data: projects } = useQuery({
    queryKey: ["/api/projects"],
  });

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

  const currentProject = Array.isArray(projects) && selectedProjectId 
    ? projects.find((p: any) => p.id === selectedProjectId) 
    : null;

  return {
    selectedProjectId,
    currentProject,
    projects
  };
}
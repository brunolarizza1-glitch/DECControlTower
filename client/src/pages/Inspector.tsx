import { SceneInspector } from "@/components/SceneInspector";

export default function Inspector() {
  // Use the default project for now
  const projectId = "project-1";
  
  return (
    <div className="container mx-auto px-4 py-6">
      <SceneInspector projectId={projectId} />
    </div>
  );
}
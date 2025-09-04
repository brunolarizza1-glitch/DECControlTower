import { useLocation } from "wouter";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Film, Wand2, CheckSquare, GitBranch, Search, Upload, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const navigationItems = [
  { path: "/", label: "Calendar", icon: Calendar },
  { path: "/scenes", label: "Scenes", icon: Film },
  { path: "/gags", label: "Gags", icon: Wand2 },
  { path: "/my-day", label: "My Day", icon: CheckSquare },
  { path: "/diffs", label: "Diffs", icon: GitBranch },
  { path: "/inspector", label: "Inspector", icon: Search },
  { path: "/import", label: "Import", icon: Upload },
  { path: "/team", label: "Team", icon: Users },
];

export function Navigation() {
  const [location, setLocation] = useLocation();
  const isMobile = useIsMobile();

  // Get unacknowledged changes count
  const { data: changes } = useQuery({
    queryKey: ["/api/users/user-1/changes/unacknowledged"],
  });

  const changesCount = Array.isArray(changes) ? changes.length : 0;

  // Use conditional JSX instead of early return to maintain hook order
  return (
    <>
      {isMobile && (
        <div className="glass-header flex items-center justify-around px-4 py-2">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.path;
          
          return (
            <button
              key={item.path}
              onClick={() => setLocation(item.path)}
              className={cn(
                "flex flex-col items-center py-2 px-3 rounded-lg transition-all duration-200 relative backdrop-filter backdrop-blur-sm",
                isActive 
                  ? "bg-primary/20 text-primary border border-primary/30 shadow-lg" 
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/30"
              )}
              data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
            >
              <Icon className="w-5 h-5 mb-1" />
              <span className="text-xs font-medium">{item.label}</span>
              {item.path === "/diffs" && changesCount > 0 && (
                <Badge 
                  variant="destructive" 
                  className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-xs font-bold p-0"
                  data-testid="badge-changes-count"
                >
                  {changesCount}
                </Badge>
              )}
            </button>
          );
        })}
        </div>
      )}
      
      {!isMobile && (
        <div className="flex flex-col items-center space-y-2 px-2">
      {navigationItems.map((item) => {
        const Icon = item.icon;
        const isActive = location === item.path;
        
        return (
          <button
            key={item.path}
            onClick={() => setLocation(item.path)}
            className={cn(
              "nav-item w-full max-w-[200px] justify-start",
              isActive && "active"
            )}
            data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
          >
            <Icon className="w-5 h-5 mr-3" />
            {item.label}
            {item.path === "/diffs" && changesCount > 0 && (
              <Badge 
                variant="destructive" 
                className="ml-auto"
                data-testid="badge-changes-count"
              >
                {changesCount}
              </Badge>
            )}
          </button>
        );
      })}
        </div>
      )}
    </>
  );
}

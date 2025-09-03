import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/hooks/useAuth";
import Calendar from "@/pages/Calendar";
import Scenes from "@/pages/Scenes";
import Gags from "@/pages/Gags";
import MyDay from "@/pages/MyDay";
import Diffs from "@/pages/Diffs";
import Inspector from "@/pages/Inspector";
import Import from "@/pages/Import";
import Settings from "@/pages/Settings";
import TeamManagement from "@/pages/TeamManagement";
import Login from "@/pages/Login";
import NotFound from "@/pages/not-found";

function Router() {
  const { user, loading } = useAuth();

  console.log('Router: loading=', loading, 'user=', user);

  if (loading) {
    console.log('Router: showing loading screen');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    console.log('Router: no user, showing login');
    return <Login />;
  }

  console.log('Router: user authenticated, showing app');

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Calendar} />
        <Route path="/scenes" component={Scenes} />
        <Route path="/gags" component={Gags} />
        <Route path="/my-day" component={MyDay} />
        <Route path="/diffs" component={Diffs} />
        <Route path="/inspector" component={Inspector} />
        <Route path="/import" component={Import} />
        <Route path="/settings" component={Settings} />
        <Route path="/team" component={TeamManagement} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

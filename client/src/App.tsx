import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import Calendar from "@/pages/Calendar";
import Scenes from "@/pages/Scenes";
import Gags from "@/pages/Gags";
import MyDay from "@/pages/MyDay";
import Diffs from "@/pages/Diffs";
import Inspector from "@/pages/Inspector";
import Import from "@/pages/Import";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Calendar} />
      <Route path="/scenes" component={Scenes} />
      <Route path="/gags" component={Gags} />
      <Route path="/my-day" component={MyDay} />
      <Route path="/diffs" component={Diffs} />
      <Route path="/inspector" component={Inspector} />
      <Route path="/import" component={Import} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Layout>
          <Router />
        </Layout>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

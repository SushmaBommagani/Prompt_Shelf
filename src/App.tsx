import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Link as NavLink } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { AuthProvider, RequireSignIn, useAuth } from "@/lib/auth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet, useNavigate } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import SignIn from "./pages/SignIn";
import Accounts from "./pages/Accounts";
import PromptDetail from "./pages/PromptDetail";
import PromptForm from "./pages/PromptForm";
import Versions from "./pages/Versions";
import Saved from "./pages/Saved";

const queryClient = new QueryClient();

const SignOutButton = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const handleSignOut = async () => {
    await signOut();
    navigate("/sign-in", { replace: true });
  };
  return (
    <Button variant="outline" size="sm" onClick={handleSignOut}>
      Sign out
    </Button>
  );
};

const TopNav = () => (
  <nav aria-label="Main" className="flex items-center gap-1">
    <Button asChild variant="ghost" size="sm">
      <NavLink to="/">Library</NavLink>
    </Button>
    <Button asChild variant="ghost" size="sm">
      <NavLink to="/saved">Saved</NavLink>
    </Button>
  </nav>
);

const SignedInLayout = () => (
  <RequireSignIn>
    <AppShell
      layout="focused"
      appName="PromptShelf"
      topBar={
        <>
          <TopNav />
          <SignOutButton />
        </>
      }
    >
      <Outlet />
    </AppShell>
  </RequireSignIn>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/sign-in" element={<SignIn />} />
            <Route element={<SignedInLayout />}>
              <Route path="/" element={<Index />} />
              <Route path="/accounts" element={<Accounts />} />
              <Route path="/saved" element={<Saved />} />
              <Route path="/prompts/new" element={<PromptForm />} />
              <Route path="/prompts/:id" element={<PromptDetail />} />
              <Route path="/prompts/:id/edit" element={<PromptForm />} />
              <Route path="/prompts/:id/versions" element={<Versions />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

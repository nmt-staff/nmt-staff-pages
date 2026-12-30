import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import PersonalPage from "@/pages/PersonalPage";
import "./lib/i18n";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <PersonalPage />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

import { useState } from "react";
import { AdminConsoleView } from "./components/AdminConsoleView";
import { AiAssistantView } from "./components/AiAssistantView";
import { CropDoctorView } from "./components/CropDoctorView";
import { DashboardLayout } from "./components/DashboardLayout";
import { FarmerDashboardHome } from "./components/FarmerDashboardHome";
import { HomePage } from "./components/HomePage";
import { KnowledgeSectionView } from "./components/KnowledgeSectionView";
import { MandiPricesView } from "./components/MandiPricesView";
import { OfflineLibraryView } from "./components/OfflineLibraryView";
import { StateKnowledgeHubView } from "./components/StateKnowledgeHubView";
import { WeatherAlertsView } from "./components/WeatherAlertsView";
import { GramProvider } from "./context/GramContext";
import { AppSection } from "./types";

function GramAppShell() {
  const [activeSection, setActiveSection] = useState<AppSection>("home");
  const [pendingPrompt, setPendingPrompt] = useState<string | undefined>(
    undefined
  );
  const [pendingTopic, setPendingTopic] = useState<AppSection | undefined>(
    undefined
  );

  const handleSelectSection = (sec: AppSection, initialPrompt?: string) => {
    if (initialPrompt) {
      setPendingPrompt(initialPrompt);
      setPendingTopic(sec);
    }
    setActiveSection(sec);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAskAiFromSection = (prompt: string, topic: AppSection) => {
    setPendingPrompt(prompt);
    setPendingTopic(topic);
    setActiveSection("chat");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <DashboardLayout
      activeSection={activeSection}
      onSelectSection={(sec) => handleSelectSection(sec)}
    >
      {activeSection === "home" && (
        <HomePage onSelectSection={handleSelectSection} />
      )}

      {activeSection === "dashboard" && (
        <FarmerDashboardHome
          onNavigate={(sec) => handleSelectSection(sec)}
          onAskAi={handleAskAiFromSection}
        />
      )}

      {activeSection === "chat" && (
        <AiAssistantView
          initialPrompt={pendingPrompt}
          initialTopic={pendingTopic}
          onConsumeInitialPrompt={() => setPendingPrompt(undefined)}
        />
      )}

      {activeSection === "crop-doctor" && <CropDoctorView />}

      {activeSection === "weather" && <WeatherAlertsView />}

      {activeSection === "mandi" && (
        <MandiPricesView onAskAi={handleAskAiFromSection} />
      )}

      {activeSection === "offline" && <OfflineLibraryView />}

      {(activeSection === "about" || activeSection === "state-hub") && (
        <StateKnowledgeHubView
          isAboutView={activeSection === "about"}
          onNavigate={handleSelectSection}
          onAskAi={handleAskAiFromSection}
        />
      )}

      {activeSection === "admin" && <AdminConsoleView />}

      {(activeSection === "agriculture" ||
        activeSection === "schemes" ||
        activeSection === "education" ||
        activeSection === "healthcare" ||
        activeSection === "services") && (
        <KnowledgeSectionView
          section={activeSection}
          onNavigate={handleSelectSection}
          onAskAi={handleAskAiFromSection}
        />
      )}
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <GramProvider>
      <GramAppShell />
    </GramProvider>
  );
}

import React from "react";
/**
 * Main application entry point.
 * Configures routing between the two main screens:
 * - /editor : Template creation and field placement
 * - /filler : Form filling and document generation
 */

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { TemplateEditorPage } from "./pages/TemplateEditorPage";
import { FormFillerPage } from "./pages/FormFillerPage";

// PrimeReact theme and styles
import "primereact/resources/themes/lara-light-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import "primeflex/primeflex.css";

export function App(): React.ReactElement {
  return (
    <BrowserRouter>
      <Routes>
        {/* Redirect root to editor */}
        <Route path="/" element={<Navigate to="/editor" replace />} />

        {/* Screen 1: Template Editor */}
        <Route path="/editor" element={<TemplateEditorPage />} />

        {/* Screen 2: Form Filler */}
        <Route path="/filler" element={<FormFillerPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

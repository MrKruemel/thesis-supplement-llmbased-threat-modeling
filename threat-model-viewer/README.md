# Threat Model Viewer - Thesis Archive

## About This Viewer

This is a **read-only viewer** extracted from the full MedicalArrow threat modeling application, provided for academic reproducibility as part of a Master's thesis.

**Important:** This viewer is a subset of the complete application. Many UI elements are visible but non-functional, to give an impression of the full application's capabilities. The complete application includes LLM-based threat generation, server-side storage, and report export features that are not available in this viewer.

---

## How to Use

### Step 1: Open the Viewer
- Locate the file **index.html** in this folder
- **Double-click** on index.html to open it in your web browser
- Recommended browsers: Chrome, Firefox, or Edge

### Step 2: Load a Threat Model
- Click the blue **"Load Model"** button in the top header bar
- A file dialog will open - select a threat model JSON file
- The model will be loaded and displayed

### Step 3: Explore
- Use the left sidebar menu to switch between views:
  - **Threat Model**: Data Flow Diagram and threat list
  - **Attack Trees**: Hierarchical attack visualization
  - **Kill Chain**: Step-by-step attack progression
- Click on elements in the diagrams to see details

**No installation or server required.** Works directly from your computer.

---

## Viewer Capabilities

| Feature | Status |
|---------|--------|
| Data Flow Diagram (DFD) visualization | Available |
| Threat list with STRIDE categories | Available |
| Attack Tree visualization | Available |
| Cyber Kill Chain visualization | Available |
| Load/view JSON threat models | Available |

---

## Not Included in This Viewer

The following features from the full MedicalArrow application are **not functional** in this viewer:

- LLM-based threat generation (STRIDE analysis, attack trees, kill chains)
- Architecture extraction from natural language descriptions
- Server-side project storage and database
- PDF/LaTeX/DOCX report generation
- Compliance mapping and regulatory analysis
- Multi-model LLM integration
- Theme customization

Some UI elements for these features remain visible to demonstrate the full application's scope.

---

## Technical Notes

- Pure HTML/CSS/JavaScript - no server required
- Uses vis-network for graph visualization
- Uses Chart.js for statistics
- Bootstrap 5 for UI components

---

## Context

This viewer was created as part of a Master's thesis on LLM-assisted threat modeling for medical devices. It allows reviewers and readers to explore pre-generated threat models without requiring access to the full application infrastructure.

For questions regarding this thesis work, please contact the author through the academic institution.

---

*Thesis Archive - For Academic Reproducibility*

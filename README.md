# Reference Data for Master's Thesis

## Generative AI in Threat Modeling of Connected Medical Devices – Opportunities, Limitations, and a Prototypical Approach

**Original Title (German):** Generative KI im Threat Modeling von vernetzten Medizingeräten – Chancen, Grenzen und ein prototypischer Ansatz

---

## Overview

This repository contains the reference data and experimental results from a master's thesis investigating the application of Large Language Models (LLMs) in threat modeling for connected medical devices. The research explores both the opportunities and risks of using generative AI for security analysis in the healthcare domain.

## Repository Structure

```
├── final_models/          # Threat model outputs from different LLMs
│   ├── anthropic/         # Claude 4.5 Sonnet results
│   ├── gemini/            # Gemini 2.5 Pro results
│   ├── GPT_4o_mini/       # GPT-4o Mini results
│   ├── GPT_5_1/           # GPT-5.1 results
│   ├── gpt_oss_120b/      # GPT-OSS 120B results
│   ├── gpt_oss_20b/       # GPT-OSS 20B results
│   ├── Llama_3_3_70B/     # Llama 3.3 70B Instruct results
│   ├── Phi_4_mini/        # Phi-4 Mini results
│   └── Qwen_2_5_72B/      # Qwen 2.5 72B results
│
├── log_data/              # Experimental logs and API usage data
│   ├── api_calls/         # API call activity logs
│   ├── llm_history/       # Complete LLM interaction history
│   └── usage/             # Token usage and cost metrics
│
├── review_loop_data/      # Review loop experiment data
│   ├── *_model.json       # Refined threat models after review loop
│   └── log/               # LLM interaction logs per model
│
├── report_template/       # LaTeX templates for regulatory reports
│   ├── regulatory_report.tex
│   └── regulatory_report_wrapper.tex
│
└── threat-model-viewer/   # Standalone web viewer for threat models
    └── index.html         # Open in browser to view threat models
```

## Data Description

### Threat Models (`final_models/`)
Each model directory contains:
- `*_model.json` – The generated threat model in structured JSON format
- `*_report_Risk_Evaluation_*.json` – Risk evaluation reports with CVSS scores and mitigation proposals

### Experimental Logs (`log_data/`)
- **api_calls/** – Aggregated API activity data from OpenRouter
- **llm_history/** – Complete interaction logs (JSON, CSV, TXT formats)
- **usage/** – Detailed token consumption and cost breakdowns

### Review Loop Data (`review_loop_data/`)
- Threat models refined through an iterative LLM-based review loop
- `*_model.json` – Refined threat model outputs after the review process
- **log/** – Complete LLM interaction histories for each review loop run (one JSON file per model)
- Covers the same set of models as in `final_models/` (GPT-4o Mini, GPT-5.1, GPT-OSS 20B/120B, Gemini 2.5 Pro, Claude 4.5 Sonnet, Llama 3.3 70B, Phi-3.5 Mini, Qwen 2.5 72B)

### Report Templates (`report_template/`)
- LaTeX templates used for generating regulatory compliance reports
- Includes wrapper template for consistent formatting

### Threat Model Viewer (`threat-model-viewer/`)
- Standalone HTML/JavaScript viewer for exploring generated threat models
- Open `index.html` in any modern browser (Chrome, Firefox, Edge)
- Visualizes Data Flow Diagrams, Attack Trees, and Cyber Kill Chains
- No server or installation required

## Models Evaluated

| Model | Used Platform |
|-------|----------|
| Claude 4.5 Sonnet | OpenRouter |
| Gemini 2.5 Pro | OpenRouter |
| GPT-5.1 | OpenRouter |
| GPT-4o Mini | OpenRouter |
| GPT-OSS 120B | OpenRouter |
| GPT-OSS 20B | OpenRouter |
| Llama 3.3 70B Instruct | OpenRouter |
| Phi-4 Mini | OpenRouter |
| Qwen 2.5 72B | OpenRouter |

## Use Case

**Important Disclaimer:** The MEDTECH-2000 is a purely fictional medical device created specifically for this research. It does not represent any real product or manufacturer. This hypothetical critical-care ventilator was designed to enable threat modeling analysis without concerns regarding proprietary information or real-world security implications.

The fictional device represents a typical connected medical device architecture with multiple attack surfaces including:
- Network interfaces (Ethernet, WLAN)
- USB maintenance ports
- RS-232 legacy service ports
- Touchscreen user interface
- Sensor and actuator controllers

## Citation

If you use this data in your research, please cite:

```bibtex
@mastersthesis{thesis2026threatmodeling,
  title     = {Generative {KI} im Threat Modeling von vernetzten Medizinger{\"a}ten -- Chancen, Grenzen und ein prototypischer Ansatz},
  author    = {Tim Christoph Krumb{\u}gel},
  year      = {2026},
  school    = {IU Internationalen Hochschule},
  type      = {Master's Thesis}
}
```

## Acknowledgments

The prototypical threat modeling application developed as part of this thesis was inspired by and builds upon concepts from:

- **Arrows** – An AI-driven threat modeling tool by [yacwagh](https://github.com/yacwagh/arrows)
  The initial UI architecture and visualization approach for Data Flow Diagrams were influenced by this project. While the implementation has diverged significantly to address medical device-specific requirements and regulatory compliance features, we gratefully acknowledge Arrows as a foundational reference.

## License

This dataset is provided for academic and research purposes. Please refer to the LICENSE file for detailed terms.

## Contact

For questions regarding this dataset or the associated thesis, please contact the author through the institutional channels provided in the thesis document.

---

*This repository serves as supplementary material for the master's thesis and is archived for reproducibility and reference purposes.*

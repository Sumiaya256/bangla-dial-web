# BanglaDial: task-oriented understanding for Bangla, English and Banglish

BanglaDial reads a sentence, predicts what the user wants (**intent**) and tags the important words
(**BIO slots**), then gives an AI answer in the same language. It is built on **BanglaTOD**, a parallel
tri-lingual dialogue dataset.

**[Live demo](https://bangla-dial-612tuxxvp-sumiaya-sharif.vercel.app/)** ·
**[Backend (Hugging Face Space)](https://huggingface.co/spaces/Sumiaya/bangladial)** ·
**[Model files](https://huggingface.co/Sumiaya/bangladial-models)** ·
**[Paper (arXiv:2610.18060)](https://arxiv.org/abs/2610.18060)** ·
**[Dataset on Hugging Face](https://huggingface.co/datasets/afri7here/BanglaTOD)**

## BanglaDial Homepage

![BanglaDial Homepage](BanglaDial-readme/images/app-home.png)
## What It Does

BanglaDial understands user queries written in **Bangla, English, or Banglish**. Whether someone is asking about an NID card, a money transfer, or a doctor, BanglaDial processes the sentence and returns structured Natural Language Understanding (NLU) results.

### Output Overview

| Output | Description | Example |
|---|---|---|
| **Intent** | Identifies what the user wants from 64 supported intents. | `nid_card_services` |
| **Domain** | Identifies the service area associated with the intent. | `government service` |
| **BIO Tags** | Assigns a label to each word using the BIO tagging scheme. | `B-service`, `I-service`, `O` |
| **Details (Slots)** | Extracts relevant information by grouping tagged words into values. | `service: নতুন এনআইডি কার্ড` |
| **Confidence** | Shows how confident the model is in its intent prediction and individual token tags. | Displayed as percentages |
| **AI Answer** | Generates a short response in the user's language and script. | Relevant steps to follow |

### Key Features

- **Multilingual Input:** Supports Bangla, English, and Banglish queries.
- **Automatic Language Detection:** Detects the input language automatically, with an option for manual language selection.
- **Context-Aware Conversations:** Maintains conversation history so follow-up questions can build on previous turns when AI-generated answers are enabled.
- **Top-3 Intent Predictions:** Displays the three most likely intent predictions.
- **BIO Tag Visualization:** Displays token-level BIO tags and allows users to copy them.
- **Model Comparison:** Compares all loaded models using the same input sentence.
- **Confidence Scores:** Provides confidence percentages for intent predictions and token-level tagging.

### Supported Domains

BanglaDial covers **9 service domains**:

1. Education
2. Government Services
3. Healthcare
4. Mobile Financial Services
5. E-commerce
6. Restaurants
7. Tourism
8. Travel
9. Hotels

### Example annotation from the dataset

`আমি নতুন এনআইডি কার্ডের জন্য আবেদন করতে চাই` (I want to apply for a new NID card)

| আমি | নতুন | এনআইডি | কার্ডের | জন্য | আবেদন | করতে | চাই |
| --- | --- | --- | --- | --- | --- | --- | --- |
| O | B-service | I-service | I-service | O | O | O | O |

Intent: `nid_card_services`. This is the human annotation, not a model prediction.

## How it works

```mermaid
flowchart LR
    U[User] --> V["Website (Vercel)"]
    V -- /api --> S["FastAPI + Gradio server (Hugging Face Space)"]
    M[("Model repo (.pt files)")] --> S
    S --> N["Joint BERT: intent head + BIO slot head"]
    S --> L["LLM API: AI answer"]
```

The model input is `[CLS] previous turns [SEP] current turn [SEP]`, with up to 3 previous turns and
256 sub-tokens. Each word's tag is read from its first sub-token.

The app can load three models. **The live demo currently has BanglaBERT only**, so English and
Banglish results there are much weaker than the best numbers below.

## Dataset: BanglaTOD

| Property | Value |
| --- | ---: |
| Dialogues | 209 |
| Turns per language | 1,563 |
| Language-specific turn records | 4,689 |
| Languages | 3 |
| Domains / intents / slot types | 9 / 64 / 348 |
| Turns per dialogue | 2 to 10 (average 7.48) |

| Domain | Dialogues | Intents |
| --- | ---: | ---: |
| Education | 50 | 9 |
| Government service | 32 | 19 |
| Healthcare | 25 | 5 |
| Mobile financial service | 25 | 5 |
| E-commerce | 25 | 10 |
| Restaurant | 16 | 5 |
| Tourist | 14 | 5 |
| Travel | 12 | 4 |
| Hotel | 10 | 2 |

Four annotators wrote the dialogues by role-playing user and system, then reviewed them manually.

Each dialogue has `dialogue_id`, `domains`, `intent` and `turns`. Each turn holds the speaker, the three
language versions with `tokens` and `slots`, a state update and the accumulated dialogue state.

```json
{
  "slot": "service",
  "surface": "নতুন এনআইডি কার্ড",
  "normalized_value": "new_nid_application",
  "start_token": 1,
  "end_token": 4
}
```

## Experiments

- Encoders: `bert-base-multilingual-cased`, `bert-base-uncased`, `sagorsarker/bangla-bert-base`
- Split by dialogue, stratified by intent: 137 train / 36 validation / 36 test
- Each model is trained on all three languages together and tested on each
- AdamW, learning rate 1.5e-5, batch 16, loss = intent + 1.5 × slot, early stopping (patience 8)
- Seeds 42, 43 and 44

## Results


Test set, mean over 3 seeds:

| Model | Test data | Intent acc. | Intent macro-F1 | Slot F1 | Joint exact match |
| --- | --- | ---: | ---: | ---: | ---: |
| mBERT | Overall | **0.601** | **0.408** | **0.330** | **0.219** |
| mBERT | Bangla | 0.605 | 0.453 | 0.323 | 0.225 |
| mBERT | English | 0.625 | 0.482 | 0.345 | 0.237 |
| mBERT | Banglish | 0.573 | 0.426 | 0.321 | 0.195 |
| BERT-base | Overall | 0.551 | 0.348 | 0.285 | 0.189 |
| BERT-base | Bangla | 0.435 | 0.317 | 0.215 | 0.148 |
| BERT-base | English | 0.620 | 0.458 | 0.308 | 0.207 |
| BERT-base | Banglish | 0.600 | 0.429 | 0.329 | 0.210 |
| BanglaBERT | Overall | 0.380 | 0.230 | 0.192 | 0.123 |
| BanglaBERT | Bangla | 0.659 | 0.478 | 0.288 | 0.203 |
| BanglaBERT | English | 0.232 | 0.149 | 0.144 | 0.077 |
| BanglaBERT | Banglish | 0.249 | 0.155 | 0.129 | 0.089 |

- mBERT is the most consistent across the three languages.
- BanglaBERT has the best Bangla intent accuracy but transfers poorly to the other two.
- Fine-grained intents (especially government services) and multi-word slots remain hard.

### Effect of dialogue context (seed 42, all languages)

| Model | With context | Without | Gain |
| --- | ---: | ---: | ---: |
| mBERT | 0.605 | 0.356 | +0.249 |
| BERT-base | 0.578 | 0.321 | +0.257 |
| BanglaBERT | 0.385 | 0.195 | +0.190 |

## Repository structure

```text
├── BanglaTOD/                  dataset, one JSON file per domain group
├── Notebooks/                  training notebooks (zipped)
│   ├── context_aware_BanglaBert(SagorSarkar).zip
│   ├── context_aware_EnglishBert.zip
│   └── context_aware_mBert (1).zip
├── images/                     figures used in this README
├── BanglaTOD_understanding.pdf paper
└── README.md
```

The app code is in the [Space](https://huggingface.co/spaces/Sumiaya/bangladial/tree/main) (server) and
[bangla-dial-web](https://github.com/Sumiaya256/bangla-dial-web) (website).

## Reproduce the training

1. Unzip a notebook and open it in Kaggle or Colab with a GPU.
2. Upload the dataset. The notebooks expect these file names:

   | File here | Name in the notebooks |
   | --- | --- |
   | `Healthcare.json` | `1HealthCare.json` |
   | `Restaurant,Tourist,Travel,Hotel.json` | `dataset_new.json` |
   | `E-commerce.json` | `e_commerce1.json` |
   | `Education.json` | `educationDomain (1).json` |
   | `Mobile_Financial_Services.json` | `finance.json` |
   | `Goverment_services.json` | `gov_service.json` |

3. Set `DATA_DIR_OVERRIDE` to your data folder and run all cells.

## Run the app locally

```bash
git clone https://huggingface.co/spaces/Sumiaya/bangladial
cd bangladial
pip install -r requirements.txt
MODEL_REPO=Sumiaya/bangladial-models python app.py
```

On Windows PowerShell, run `$env:MODEL_REPO="Sumiaya/bangladial-models"` and then `python app.py`.
Open http://127.0.0.1:7860. For AI answers, also set `LLM_API_KEY` (never commit it).

## Known issues

- **Slot boundaries are inconsistent.** Some files use `end_token` as the last word of a slot, others as
  one past it. The notebooks assume "one past", so the last word of many multi-word slots was labelled
  `O` in training and testing. The reported slot and joint scores were measured on those labels.
- 348 slot types is very fine-grained for this data size, and many are rare.

## Limitations

The dataset is small, uneven across domains and built by role-play. It may not reflect real Banglish
spelling or natural code-switching. Predictions and AI answers can be wrong; check official sources for
government, health and money matters, and do not enter private information.

## Authors

Afrina Alam Lamia, Sumiaya Sharif, Prottoy Modak, Ohiduzzaman Rayhan and Nafis Sadeq,
East West University, Dhaka.

## Citation

```bibtex
@misc{lamia2026banglatod,
  title         = {A Benchmark for Bangla Task-Oriented Dialogue Understanding},
  author        = {Lamia, Afrina Alam and Sharif, Sumiaya and Modak, Prottoy and Rayhan, Ohiduzzaman and Sadeq, Nafis},
  year          = {2026},
  eprint        = {2610.18060},
  archivePrefix = {arXiv},
  primaryClass  = {cs.CL}
}
```

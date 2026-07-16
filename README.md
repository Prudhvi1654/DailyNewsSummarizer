# 📰 Daily News Summarizer

An AI-powered web application that summarizes lengthy news articles into concise, meaningful summaries using a locally running Large Language Model (LLM).

The application uses **React** for the frontend, **Flask** for the backend, **Ollama** to run the **Qwen2.5** model locally, and supports **LoRA fine-tuning** for customizing the model with your own news dataset.

---

# 📖 Overview

Reading long news articles can be time-consuming.

This application allows users to paste a news article into a simple web interface and instantly receive a short AI-generated summary.

Since the model runs locally through Ollama, your data never leaves your computer, ensuring privacy and fast response times.

---

# ✨ Features

- 📰 AI-powered News Summarization
- ⚡ Fast Local Inference using Ollama
- 🤖 Qwen2.5 Large Language Model
- 🎯 LoRA Fine-tuning Support
- 🌐 Flask REST API
- 💻 Modern React + Vite Frontend
- 📋 Copy Summary with One Click
- 🌙 Responsive Dark Theme
- ❗ Proper Error Handling

---

# 🛠️ Tech Stack

## Frontend

- React
- Vite
- JavaScript
- CSS

## Backend

- Python
- Flask
- Flask-CORS

## AI & Machine Learning

- Ollama
- Qwen2.5
- Transformers
- PEFT
- LoRA
- PyTorch

---

# 📁 Project Structure

```text
DailyNewsSummarizer/

├── backend/
│   ├── app.py
│   ├── summarizer.py
│   └── requirements.txt
│
├── dataset/
│   └── news.csv
│
├── fine_tuning/
│   ├── prepare_dataset.py
│   └── train.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── NewsSummarizer.jsx
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── vite.config.js
│
├── outputs/
├── screenshots/
├── README.md
├── QUICKSTART.md
└── LORA_FINETUNING_GUIDE.md
```

---

# ⚙️ How It Works

```text
             User
               │
               ▼
      React Frontend
               │
               ▼
        Flask REST API
               │
               ▼
            Ollama
               │
               ▼
       Qwen2.5 LLM Model
               │
               ▼
      Generated Summary
               │
               ▼
      Displayed in Browser
```

---

# 🚀 Getting Started

## 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/DailyNewsSummarizer.git

cd DailyNewsSummarizer
```

---

## 2. Install Backend Dependencies

```bash
pip install -r backend/requirements.txt
```

---

## 3. Install Frontend Dependencies

```bash
cd frontend

npm install
```

---

## 4. Install Ollama

Download and install Ollama from:

https://ollama.com

Verify the installation:

```bash
ollama --version
```

---

## 5. Download the Qwen2.5 Model

```bash
ollama pull qwen2.5
```

---

# ▶️ Running the Application

## Start the Backend

```bash
cd backend

python app.py
```

Backend URL

```
http://127.0.0.1:5000
```

---

## Start the Frontend

Open another terminal.

```bash
cd frontend

npm run dev
```

Frontend URL

```
http://localhost:5173
```

Open the browser and visit:

```
http://localhost:5173
```

---

# 📝 Using the Application

1. Open the web application.
2. Paste a news article into the text box.
3. Click **Generate Summary**.
4. Wait a few seconds.
5. Read or copy the generated summary.

---

# 📊 Dataset

The training dataset is stored inside:

```text
dataset/news.csv
```

Example:

```csv
article,summary

Long News Article...,Short Summary...
```

---

# 🧠 LoRA Fine-Tuning

## Step 1: Prepare Dataset

Convert the CSV dataset into JSONL format.

```bash
python fine_tuning/prepare_dataset.py
```

Output:

```
train.jsonl
```

---

## Step 2: Train the Model

```bash
python fine_tuning/train.py
```

Generated adapter files:

```
adapter_model.safetensors
adapter_config.json
tokenizer.json
tokenizer_config.json
```

These files are stored inside:

```
outputs/
```

---

# ☁️ Why Use Google Colab?

Training an LLM requires a GPU.

Most personal laptops don't have enough GPU memory for efficient training.

Google Colab provides a free GPU that significantly speeds up LoRA fine-tuning.

Workflow:

```text
Dataset

      │

      ▼

Google Colab

      │

      ▼

LoRA Training

      │

      ▼

Download Adapter Files

      │

      ▼

Place in outputs/

      │

      ▼

Use with Ollama
```

---

# 📸 Screenshots

Add screenshots for:

- Project Structure
- Ollama Installation
- Downloading Qwen2.5
- Dataset
- JSON Dataset
- LoRA Training
- Training Completed
- Outputs Folder
- Home Page
- Generated Summary

Example:

```text
screenshots/

home.png

summary.png

training.png

dataset.png
```

---

# 📌 Future Improvements

- 🌍 Multi-language Summarization
- 📰 Live News API Integration
- 📄 PDF Summarization
- 👤 User Authentication
- 💾 Save Summary History
- 📥 Export Summary as PDF
- 🎤 Voice Input
- 📱 Mobile Application

---

# 📚 Learning Outcomes

This project helped in understanding:

- React Development
- Flask REST APIs
- Client-Server Architecture
- Ollama Integration
- Prompt Engineering
- Local LLM Deployment
- LoRA Fine-Tuning
- Dataset Preparation
- PEFT (Parameter-Efficient Fine-Tuning)

---

# 🤝 Contributing

Contributions are welcome!

If you find a bug or have suggestions for improvement, feel free to fork the repository and submit a pull request.

---

# 📄 License

This project is created for educational and learning purposes.
=======
# Team22_cohort_2026
>>>>>>> ce85485d6b17d2bdd5cddd7fe427f869226c6e8d

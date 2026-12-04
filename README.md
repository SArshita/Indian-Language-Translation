# BhashaLink

BhashaLink is a translation app for English and six Indian languages: Hindi,
Marathi, Bengali, Kannada, Telugu, and Tamil. Type a message or use your
browser's speech-recognition feature, translate it, copy or download the result,
and generate spoken audio.

Translation and audio generation use online Google services through the Python
API. Speech recognition uses the browser's Web Speech API and depends on browser
support and microphone permission.

## Requirements

- Python 3.10 or later
- Node.js 18 or later
- An internet connection for translation, transcription, and speech generation

## Run locally

Open two terminals from the project root.

In the first terminal, create and activate a Python environment, install the
API dependencies, and start the backend:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

In the second terminal, install the frontend dependencies and start Vite:

```powershell
cd frontend
npm install
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173`). Vite
forwards `/api` requests to the Python backend at `http://127.0.0.1:8000`.
Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

## Verify

Run the backend unit tests:

```powershell
python -m unittest discover -s tests
```

Build the frontend:

```powershell
cd frontend
npm run build
```

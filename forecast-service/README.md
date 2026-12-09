# forecast-service

Service Python (FastAPI + TimesFM 2.5) qui prévoit la demande en poches de sang (US11).
Laravel l'appelle sur `FORECAST_SERVICE_URL` (par défaut `http://127.0.0.1:8001`).

## Installation (une seule fois)

```powershell
cd forecast-service
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## Lancement

```powershell
cd forecast-service
.\.venv\Scripts\Activate.ps1
uvicorn main:app --port 8001
```

Le premier lancement télécharge les poids du modèle (~0,9 Go) dans le cache Hugging Face.

## Routes

- `GET /health` → `{"status": "ok", "model_loaded": true}`
- `POST /forecast` `{"series": {"O+": [4, 6, 5, 8, 7, 6, 9]}, "horizon": 3}` → `{"model", "horizon", "forecast": {"O+": [...]}, "upper": {"O+": [...]}}`
  - `forecast` : prévision centrale ; `upper` : scénario haut (décile 90 %).
  - Au moins 7 jours d'historique par série, horizon de 1 à 30 jours.

Seuls des nombres sont envoyés : aucune donnée personnelle.
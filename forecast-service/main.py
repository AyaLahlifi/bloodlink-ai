"""
Service de prévision de la demande en sang (US11).

Laravel envoie, pour chaque groupe sanguin, le nombre de poches demandées par jour.
Le service renvoie la prévision de TimesFM 2.5 (modèle préentraîné de Google Research).
Aucune donnée personnelle n'arrive ici : seulement des nombres.

Lancement : uvicorn main:app --port 8001
"""

import time
from contextlib import asynccontextmanager

import numpy as np
import timesfm
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

MODEL_ID = "google/timesfm-2.5-200m-pytorch"
MAX_HORIZON = 30  # jours
MIN_HISTORY = 7  # jours d'historique minimum par série
MAX_SERIES = 8  # un par groupe sanguin

model = None


def load_model():
    """Charge TimesFM une seule fois (le premier lancement télécharge les poids, ~0,9 Go)."""
    # torch_compile=False : torch.compile a besoin d'un compilateur C++ et échoue souvent sous Windows
    loaded = timesfm.TimesFM_2p5_200M_torch.from_pretrained(MODEL_ID, torch_compile=False)
    loaded.compile(
        timesfm.ForecastConfig(
            max_context=512,  # au plus 512 jours d'historique utilisés
            max_horizon=128,
            normalize_inputs=True,
            use_continuous_quantile_head=True,
            force_flip_invariance=True,
            infer_is_positive=True,  # demande toujours >= 0
            fix_quantile_crossing=True,
        )
    )
    return loaded


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model
    start = time.perf_counter()
    model = load_model()
    print(f"TimesFM 2.5 chargé en {time.perf_counter() - start:.1f} s")
    yield


app = FastAPI(title="BloodLink AI - service de prévision", lifespan=lifespan)


class ForecastRequest(BaseModel):
    # Exemple : {"series": {"O+": [4, 6, 5, 8, 7, 6, 9]}, "horizon": 3}
    series: dict[str, list[float]]
    horizon: int = Field(default=3, ge=1, le=MAX_HORIZON)


class ForecastResponse(BaseModel):
    model: str
    horizon: int
    forecast: dict[str, list[float]]  # prévision centrale, jour par jour
    upper: dict[str, list[float]]  # scénario haut (90 %), pour être prudent sur les pénuries


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.post("/forecast", response_model=ForecastResponse)
def forecast(request: ForecastRequest):
    if model is None:
        raise HTTPException(503, "Le modèle n'est pas encore chargé.")
    if not 1 <= len(request.series) <= MAX_SERIES:
        raise HTTPException(422, f"Envoyez entre 1 et {MAX_SERIES} séries.")

    groups = list(request.series)
    for group in groups:
        values = request.series[group]
        if len(values) < MIN_HISTORY:
            raise HTTPException(422, f"Série {group} : au moins {MIN_HISTORY} jours d'historique.")
        if any(value < 0 for value in values):
            raise HTTPException(422, f"Série {group} : les quantités doivent être positives.")

    inputs = [np.array(request.series[group], dtype=np.float32) for group in groups]
    points, quantiles = model.forecast(horizon=request.horizon, inputs=inputs)

    # quantiles[i, jour] contient 10 valeurs : la moyenne, puis les déciles 10 % ... 90 %.
    # L'indice 9 est donc le décile 90 % : « dans 9 cas sur 10, la demande reste en dessous ».
    def clean(values) -> list[float]:
        return [round(max(0.0, float(value)), 2) for value in values[: request.horizon]]

    return {
        "model": MODEL_ID,
        "horizon": request.horizon,
        "forecast": {group: clean(points[i]) for i, group in enumerate(groups)},
        "upper": {group: clean(quantiles[i][:, 9]) for i, group in enumerate(groups)},
    }
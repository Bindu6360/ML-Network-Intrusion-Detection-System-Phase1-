from fastapi import FastAPI

from app.api.routes.datasets import router as datasets_router
from app.api.routes.monitoring import router as monitoring_router
from app.api.routes.models import router as models_router

app = FastAPI(
    title="HSBFE Intrusion Detection System API",
    description=(
        "Upload and prepare labeled KDD Cup 1999 connection records, train "
        "feature-selected Random Forest and Decision Tree classifiers, evaluate "
        "multiclass metrics, predict intrusion categories, and optionally passively "
        "monitor traffic through Scapy where capture permissions are available."
    ),
    version="0.3.0",
)

app.include_router(datasets_router)
app.include_router(models_router)
app.include_router(monitoring_router)


@app.get("/api/health", tags=["health"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "phase": "2", "service": "hsbfe-ids"}

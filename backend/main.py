import logging
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import router as core_router
from api.analytics import router as analytics_router
from api.fabric_care import router as fabric_care_router

# Configure base logger
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

def create_app() -> FastAPI:
    app = FastAPI(
        title="GarmentIQ",
        version="1.0.0",
        description="Enterprise AI Knowledge Intelligence Platform for the Garment & Textile Industry"
    )

    # CORS configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Include routes
    app.include_router(core_router, prefix="/api/v1")
    app.include_router(analytics_router, prefix="/api/v1/analytics")
    app.include_router(fabric_care_router, prefix="/api/v1")

    # Mount static files for TFD dataset images
    import os
    from fastapi.staticfiles import StaticFiles
    data_dir = os.path.join(os.getcwd(), "data")
    if os.path.exists(data_dir):
        app.mount("/static", StaticFiles(directory=data_dir), name="static")
    
    # Root redirect or generic info
    @app.get("/")
    def home():
        return {
            "project": "GarmentIQ API",
            "status": "Running",
            "version": "1.0.0"
        }

    # Trigger reload after index update
    return app

app = create_app()

if __name__ == "__main__":
    import uvicorn
    # Typically run via `uvicorn main:app --reload`
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
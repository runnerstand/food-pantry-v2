# Smart Pantry Backend

FastAPI backend for the Smart Pantry app.

## Setup

From the `backend` directory, create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install -r requirements-dev.txt
```

Run the API locally:

```powershell
uvicorn app.main:app --reload
```

The health check is available at:

```text
http://127.0.0.1:8000/health
```

Run tests:

```powershell
python -m pytest
```

## Dependencies

- `fastapi`: web framework for the API.
- `uvicorn`: local ASGI server for running FastAPI.

## Development dependencies

- `pytest`: test runner.
- `httpx`: HTTP client used by FastAPI's test client.

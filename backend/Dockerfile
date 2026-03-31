FROM ghcr.io/astral-sh/uv:latest AS uv-builder

FROM python:3.14

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

COPY pyproject.toml uv.lock /app/
RUN uv sync --frozen

COPY src /app/src

EXPOSE 8000

CMD ["uv", "run", "uvicorn", "src.web.main:app", "--host", "0.0.0.0", "--port", "8000"]

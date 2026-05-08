# ---- Stage 1: Build frontend ----
FROM node:20-alpine AS frontend-build

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --production=false
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: Python runtime ----
FROM python:3.12-slim

# Metadata
LABEL maintainer="TestEstimate Pro"
LABEL description="AI-assisted Test Effort Estimation Tool"

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY *.py ./
COPY mock_test_effort_data.xlsx ./
COPY .env.example .env

# Copy frontend build from stage 1
COPY --from=frontend-build /app/static ./static

# Create directories
RUN mkdir -p output_reports output_charts

# Environment
ENV PORT=5000
ENV FLASK_DEBUG=false
ENV SECRET_KEY=change-this-in-production
ENV PYTHONUNBUFFERED=1

EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:5000/api/health')"

# Start
CMD ["gunicorn", "api_server:app", "--bind", "0.0.0.0:5000", "--workers", "4", "--timeout", "120", "--access-logfile", "-"]

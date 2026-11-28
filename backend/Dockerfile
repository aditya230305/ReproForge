FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN groupadd --system reproforge \
    && useradd --system --gid reproforge --home-dir /home/reproforge --create-home reproforge \
    && chown -R reproforge:reproforge /app /home/reproforge

USER reproforge

EXPOSE 8000

CMD ["python", "-m", "app"]

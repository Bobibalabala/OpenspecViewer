#!/bin/bash
set -e

IMAGE="openspec-viewer"
CONTAINER="openspec-viewer"
HOST_PORT="8112"
CONTAINER_PORT="8765"

echo "=== Building Docker image: $IMAGE ==="
docker build -t "$IMAGE" .

if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER}$"; then
  echo "=== Stopping existing container ==="
  docker stop "$CONTAINER" 2>/dev/null || true
  docker rm "$CONTAINER" 2>/dev/null || true
fi

echo "=== Starting container on port $HOST_PORT ==="
docker run -d \
  --name "$CONTAINER" \
  -p "${HOST_PORT}:${CONTAINER_PORT}" \
  -v openspec-config:/root/.openspec-viewer \
  -v "$HOME:/projects:ro" \
  --restart unless-stopped \
  "$IMAGE"

echo ""
echo "✅ OpenSpec Viewer is running!"
echo "   http://localhost:${HOST_PORT}"

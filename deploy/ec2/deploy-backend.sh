#!/usr/bin/env bash

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <docker-image>"
  exit 1
fi

IMAGE_NAME="$1"

docker network create experiment9-network || true
docker pull "$IMAGE_NAME"
docker rm -f experiment9-backend || true
docker run -d \
  --name experiment9-backend \
  --restart unless-stopped \
  --network experiment9-network \
  -p 5000:5000 \
  --env-file /opt/experiment9/backend.env \
  "$IMAGE_NAME"


#!/bin/bash
set -e

if [ "$EMBEDDED_QDRANT" = "true" ]; then
    echo "Starting embedded Qdrant..."
    mkdir -p /app/qdrant_data/storage /app/qdrant_data/snapshots
    (
        cd /app/qdrant_data
        QDRANT__STORAGE__STORAGE_PATH=/app/qdrant_data/storage \
        QDRANT__STORAGE__SNAPSHOTS_PATH=/app/qdrant_data/snapshots \
        QDRANT__TELEMETRY_DISABLED=true \
        /usr/local/bin/qdrant
    ) &

    # Wait until Qdrant port 6333 is ready
    for i in $(seq 1 30); do
        if (echo > /dev/tcp/127.0.0.1/6333) >/dev/null 2>&1; then
            echo "Qdrant is ready!"
            break
        fi
        sleep 1
    done
fi

exec npm start

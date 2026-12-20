# Stage 1: Official Qdrant binary
FROM qdrant/qdrant:latest AS qdrant-bin

# Stage 2: Node.js backend
FROM node:24-slim

WORKDIR /app

# Install runtime libraries needed by Qdrant binary
RUN apt-get update && apt-get install -y --no-install-recommends libunwind8 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=qdrant-bin /qdrant/qdrant /usr/local/bin/qdrant

# Install backend dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy server source code and startup script
COPY index.js ./
COPY src ./src
COPY start.sh ./

# Fix Windows line endings and allow non-root Hugging Face Space permissions
RUN sed -i 's/\r$//' /app/start.sh \
    && chmod +x /app/start.sh \
    && mkdir -p /app/data /app/qdrant_data /app/node_modules/@huggingface/transformers/.cache \
    && chmod -R 777 /app/data /app/qdrant_data /app/node_modules/@huggingface/transformers/.cache

EXPOSE 5000 7860

CMD ["./start.sh"]

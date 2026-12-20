FROM node:24-slim

WORKDIR /app

# Install backend dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy server source code
COPY index.js ./
COPY src ./src

EXPOSE 5000

CMD ["npm", "start"]

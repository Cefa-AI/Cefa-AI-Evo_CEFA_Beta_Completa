FROM node:20-slim

# Install system dependencies required by Baileys / canvas
RUN apt-get update && apt-get install -y \
    libvips-dev \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files first for layer caching
COPY package*.json ./

RUN npm ci --omit=dev

# Copy source
COPY . .

# Sessions directory
RUN mkdir -p /app/sessions

EXPOSE 8080

ENV NODE_ENV=production \
    PORT=8080 \
    SESSIONS_DIR=/app/sessions

CMD ["node", "src/index.js"]

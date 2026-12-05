# Warmstart — single-container demo.
# The API also serves the built Vite frontend, so one port is enough.
FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production \
    PORT=4178 \
    DATA_DIR=/data \
    SEED_PATH=/app/data/startups.json

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Seed/reference files live in the image; /data is the writable volume.
RUN mkdir -p /data && cp data/startups.json data/sample-cv.txt data/email-report.json /data/

EXPOSE 4178

# If a blank volume is mounted at /data, restore the reference files once.
CMD ["sh", "-c", "test -f /data/startups.json || cp /app/data/startups.json /data/; test -f /data/sample-cv.txt || cp /app/data/sample-cv.txt /data/; test -f /data/email-report.json || cp /app/data/email-report.json /data/; npm start"]

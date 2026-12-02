FROM node:22-slim

ENV NODE_ENV=production HOST=0.0.0.0
WORKDIR /app

COPY . .

EXPOSE 8080

CMD ["node", "server.js"]

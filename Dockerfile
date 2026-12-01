FROM node:22-slim

ENV NODE_ENV=production
WORKDIR /app

COPY . .

EXPOSE 8080

CMD ["node", "server.js"]

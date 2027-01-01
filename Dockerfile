FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY bin ./bin
RUN chmod +x ./bin/causivo-brain-mcp.mjs

ENTRYPOINT ["node", "/app/bin/causivo-brain-mcp.mjs"]

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4173 CDS_DB_PATH=/app/data/fieldnote.sqlite
COPY --chown=node:node package.json server.mjs README.md .env.example ./
COPY --chown=node:node content ./content
COPY --chown=node:node public ./public
COPY --chown=node:node scripts ./scripts
RUN mkdir -p /app/data && chown node:node /app/data
USER node
EXPOSE 4173
VOLUME ["/app/data"]
CMD ["node", "server.mjs"]

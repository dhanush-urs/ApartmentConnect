FROM node:24-bookworm-slim
WORKDIR /app
COPY public/ public/
COPY worker/api.mjs worker/shell.html worker/
COPY drizzle/0000_odd_lake.sql drizzle/
COPY render.mjs ./
USER node
EXPOSE 10000
CMD ["node","render.mjs"]

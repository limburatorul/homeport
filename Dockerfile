FROM node:22-alpine
# Only needed for installing from compose files.
RUN apk add --no-cache docker-cli docker-cli-compose
WORKDIR /app
COPY server.js ./
COPY public ./public
VOLUME /app/data
EXPOSE 3000
# Runs as root: it needs the Docker socket, which is root-equivalent anyway.
CMD ["node", "server.js"]

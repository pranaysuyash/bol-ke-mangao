FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
# Compose publishes this port on 127.0.0.1 only. The image itself must listen
# inside the container, so it opts in to the wider bind explicitly.
ENV HOST=0.0.0.0
EXPOSE 3000
USER node
CMD ["node", "server.js"]

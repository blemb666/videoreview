FROM node:20-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
RUN mkdir -p uploads data thumbnails && chmod -R 777 uploads data thumbnails
EXPOSE 4000
CMD ["node", "server.js"]

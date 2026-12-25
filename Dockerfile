FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

RUN npm install && npm install --prefix server && npm install --prefix client

COPY . .

RUN npm run build && npm run seed && npm run add-famous \
    && mkdir -p /app/server/data /app/server/uploads/covers \
    && chmod -R 777 /app/server/data /app/server/uploads

ENV PORT=7860
EXPOSE 7860

CMD ["npm", "start"]

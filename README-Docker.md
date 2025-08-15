
# Docker Setup

## Development with Docker

```bash
# Build and run in development mode
docker-compose up app-dev

# Or build and run manually
docker build -t meme-dating .
docker run -p 5000:5000 -e NODE_ENV=development meme-dating
```

## Production with Docker

```bash
# Build and run in production mode
docker-compose up app

# Or build and run manually
docker build -t meme-dating .
docker run -p 5000:5000 -e NODE_ENV=production meme-dating
```

## Standard Replit Development

```bash
npm install
npm run dev
```

The application will be available at http://localhost:5000

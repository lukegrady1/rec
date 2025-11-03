@echo off
echo Rebuilding web container with latest code changes...
docker compose up -d --build web
echo.
echo Done! The web container has been rebuilt.
echo Open http://localhost:5173 in your browser.

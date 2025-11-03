@echo off
echo Rebuilding all containers with latest code changes...
docker compose up -d --build
echo.
echo Done! All containers have been rebuilt.
echo.
echo Services running:
docker compose ps
echo.
echo Open http://localhost:5173 in your browser.

# Tromsø · febrero 2027

App del viaje a Tromsø (4 al 7 de febrero de 2027). Página única (`index.html`) que se instala en el celular, funciona sin conexión gracias al service worker (`sw.js`) y guarda los datos del grupo en Upstash Redis.

## Funciones del servidor (Vercel)
- `api/state.js`: datos compartidos (comentarios, "me interesa", checklist, puertas cargadas a mano, notas). Guarda todo en la clave `tromso_state` de una base Redis conectada desde Vercel Storage (Upstash o Redis oficial).
- `api/flight.js`: estado en vivo de DY1147 y DY1146 en el aeropuerto de Tromsø, con el feed público de Avinor (asrv.avinor.no). Flight data from Avinor.
- `api/aurora.js`: índice Kp (3 días y 27 días) y probabilidad OVATION sobre Tromsø, de NOAA SWPC.

Desde el navegador: nubes y clima (Open-Meteo), tipo de cambio (Frankfurter), fotos (Wikipedia) y mapa (Leaflet + OpenStreetMap).

## Puesta en marcha
1. Importar el repo en Vercel, sin framework ni comando de build.
2. En Storage, crear o conectar una base Redis (Upstash for Redis o Redis) al proyecto `tromso`.

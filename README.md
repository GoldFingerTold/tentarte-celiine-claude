# Sitio web — Tentarte (subdominio de celinestajcer.com.ar)

Sitio de una sola página (Inicio, Qué es Tentarte, Colaboraciones, Contacto) con panel de
administración, pensado para vivir en `tentarte.celinestajcer.com.ar`. Proyecto para
Celine (amiga de Hugo) — cuarta web que le hace en 20 años, esta vez como subdominio de
su sitio principal.

Contenido inicial tomado de un flyer de la marca: nombre, lema ("Tinta Sensorial, Regalos
Con Sentido"), categorías (Arte Terapia / Aromaterapia) y dos colaboraciones (Chispa
Mística Velas, Arcones Terapéuticos). Es un punto de partida — Celine puede ampliar todo
desde el panel.

## Arquitectura

Misma base que los demás sitios (Celine, Le Coin, Leprett, Candilejas): Node.js +
Express + MongoDB Atlas + panel `/admin` sin build de frontend. Paleta propia (negro
cálido + dorado + vino), tomada del flyer de la marca — no comparte diseño con
`celinestajcer.com.ar`.

**Colaboraciones** funciona como una lista editable (agregar/editar/borrar/reordenar),
para que Celine pueda sumar nuevos espacios amigos con el tiempo, no solo los 2 iniciales.

## Instalación y desarrollo local

Mismos pasos que los otros proyectos - ver el README de `sitio-celine-stajcer` para el
detalle de cómo armar el cluster gratis en MongoDB Atlas.

```
npm install
copy .env.example .env
```

Completá `MONGODB_URI`, `ADMIN_PASSWORD` y `SESSION_SECRET`, después:

```
npm start
```

## Estado actual

- ✅ Frontend + backend + panel completos y probados localmente (login, textos,
  colaboraciones, mensajes, cambio de contraseña).
- ⏳ **Sin desplegar todavía** — falta: repo de GitHub, Project propio en MongoDB Atlas,
  y configurar el subdominio `tentarte.celinestajcer.com.ar` en Hostinger (como una app
  Node aparte, apuntada desde ese subdominio).
- ⏳ Sin logo propio cargado (solo el nombre en texto estilizado) ni fotos - Hugo tiene
  el flyer combinado de la marca pero no los archivos de logo sueltos.
- 💸 Sitio gratuito / sin cobrar (favor personal de Hugo a Celine).

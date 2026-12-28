# Web de acceso: https://reyapps.pages.dev

Página única con enlaces a Meca-Rey, Quiz-Rey, Conta-Rey, Finan-Rey, Escape-Rey, RRHH-Rey y Ofimática-Rey.

- **Añadir o cambiar una aplicación:** edita la lista `APPS` de `index.html`. Una aplicación sin
  enlaces (`links: []`) sale como «Próximamente»; con `beta: true` lleva la etiqueta «En pruebas», y `status` cambia el texto de «Próximamente» (por ejemplo, «En desarrollo»).
- **Apps en Render (gratis):** se duermen tras unos 15 minutos sin visitas y tardan en despertar.
  Pon su dirección en `wake` y la página la despertará en segundo plano nada más abrirse.
- **Publicar:** desde la raíz del repositorio,

  ```bash
  CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node scripts/deploy-portal.mjs
  ```

  (el token necesita permiso «Cloudflare Pages: Editar»).

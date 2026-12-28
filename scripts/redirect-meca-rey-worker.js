// Meca-Rey se ha mudado: redirige la dirección antigua a la nueva, conservando la ruta.
export default {
  async fetch(request) {
    const url = new URL(request.url);
    return Response.redirect('https://meca-rey.pages.dev' + url.pathname + url.search, 301);
  },
};

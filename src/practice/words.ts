// Palabras corrientes en español (oficina y vida diaria) para generar ejercicios de refuerzo.
export const WORDS: string[] = [...new Set(`
a al algo alguien antes año años aquí así aún bajo bien bueno cada calle cambio caja cama campo casa caso
centro cerca cierto ciudad claro clase cliente clientes coche cola color como compra compras con contra
copia correo correos cosa cosas cuando cuenta cuentas cuál cuánto cuatro curso cursos dar dato datos de
debe decir dejar del desde después día días dinero dirección doce donde dos durante el ella empresa
empresas en encima entre entrada envío equipo es escribir ese eso esta estado este esto examen éxito
fácil factura facturas fecha fechas feliz fin final firma forma frase fuera fuerte gasto gastos gente
gestión gracias grande grupo grupos guardar gusto habla hacer hacia hasta hay hecho hoja hojas hola
hombre hora horario horas hoy idea igual importe impuesto informe informes jefe jefa joven juego jueves
julio junio junta justo kilo kilos lado largo lectura letra lejos libro libros línea lista llamada
llave llegar lleno lluvia local lugar lunes luz madre mañana mano mapa marca martes marzo más mayo
mayor medio mejor menos mensaje mes mesa meses mientras miércoles mil minuto minutos mismo modelo
momento mucho muy nada nadie negocio ninguno noche nombre nota noticia nuevo número nunca objeto
obra oferta oficina ojo once orden otro otros padre pago pagos página país palabra papel para parte
pasar paso pedido pedidos pequeño perfil pero persona personal pie pieza plan plazo poco poder por
porque precio pregunta primero producto productos pronto propio próximo pueblo puerta pues punto
quedar queja qué quien quince quizá razón recibo red regla reloj respuesta resumen reunión revisar
rápido saber sábado sala salida saldo salir seguro semana sede señor señora ser servicio siempre siete
silla sin sistema sobre socio sol solo sueldo suma tabla también tanto tarde tarea tareas tarifa
teclado teléfono tema tiempo tienda tipo todo todos total trabajo tres turno último uno usuario
valor varios vale venta ventas ver verano vez viaje viernes visita vista volver voz ya zona
abrir acta actas acuerdo agenda ahorro alta ambos amigo ancho apoyo archivo archivos asunto atención
aviso ayuda ayudar banco barato beneficio bloque borrador buzón cajón calidad cálculo carpeta carta
cartas catálogo cifra cita citas código cobro coste crédito cuota débito deuda deudas descuento
documento documentos empleo encargo entrega envíos error errores esquema factor fax fichero ficheros
fiscal gerente grapa gráfico historial índice inventario jornada lápiz letra libreta marcador memoria
mercado mostrador nómina nóminas norma normas oficial orden pantalla pedir pendiente plantilla póliza
portátil presupuesto proveedor proveedores recado registro rellenar remitente renta sello sellos
sobres socio sucursal tasa tecla teclas título trámite trámites ventanilla zumo
`.trim().split(/\s+/))];

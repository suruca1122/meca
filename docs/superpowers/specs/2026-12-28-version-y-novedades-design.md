# Versión y novedades para el profesorado — diseño (corto)

Estado: **aprobado, pendiente de implementar** (decisión del 28-12-2026: dejarlo preparado, no construirlo todavía).

## Por qué

El profesorado y Administración no tienen forma de saber que Meca-Rey ha cambiado salvo que se lo cuente
alguien. Se quiere que se enteren de cada versión con cambios visibles sin tener que buscarlo.

## Qué se hace

1. **Número de versión en el pie** de todas las pantallas: «Meca-Rey 1.6 · IES Rey Don García…».
   Para profesorado y Administración es un enlace a «Novedades»; el alumnado ve el número sin enlace.
2. **Página «Novedades»** (solo profesorado y Administración): versiones de la más reciente a la más
   antigua, cada una con fecha y cambios en frases cortas, en lenguaje de quien usa la web.
3. **Aviso al entrar**: la primera vez que un docente o Administración entra con una versión nueva sale una
   tarjeta «Novedades de la versión X» con sus cambios y el botón «Entendido». No vuelve hasta la siguiente.
   - Se recuerda en el navegador (`localStorage`, clave con la última versión vista). Sin base de datos:
     en otro ordenador se verá una vez más. Coste aceptado.
   - Quien entra por primera vez (sin nada guardado) ve solo la última versión.
4. **Historial reconstruido** desde la 1.0 (borrador abajo), revisado por la responsable antes de publicar.
5. **A partir de ahora**: cada publicación con cambios visibles sube la versión y añade su entrada.
   Los arreglos sin cambios visibles no suben de versión ni muestran aviso.

## Lo que no se hace

- Avisos al alumnado.
- Correos o notificaciones fuera de la web.

## Formas descartadas

- Solo el número en el pie: nadie lo mira.
- Solo la página de novedades: hay que acordarse de ir a verla.

## Para quien lo construya (decisiones abiertas, de criterio propio)

- Las novedades viven en un archivo de datos del proyecto (p. ej. `src/novedades.ts`: lista de
  `{ version, fecha, cambios: string[] }`); la versión del pie sale de la primera entrada, no de
  `package.json` (que está en `0.0.0`). Una sola fuente de verdad.
- Ruta de la página: por ejemplo `/novedades`, protegida para `teacher` y `admin`.
- El aviso se muestra en la zona del profesorado y en Administración, no en la pantalla pública de
  competiciones ni en la del alumnado.
- Pruebas: aviso sale con versión nueva y no tras «Entendido»; no sale al alumnado; enlace del pie solo
  para profesorado y Administración.

## Borrador del historial (reconstruido del repositorio, pendiente de revisión)

Fechas = días de trabajo según el historial de cambios; la publicación fue el mismo día o el siguiente.

**1.6 · 23–27 dic. 2026**
- Nueva dirección: https://meca-rey.pages.dev (las antiguas ya no se usan; mecarey.pages.dev redirige a la nueva).
- Meca-Rey cambia de color: ahora es violeta.

**1.5 · 22 dic. 2026**
- Cada lección tiene 8 ejercicios. Lo que el alumnado ya había superado se respeta.
- Velocidad mínima por grupo para superar una lección (por defecto, la de aprobado), que cada docente ajusta.
- Enhorabuena al superar una lección y consejos cuando una lección se resiste.
- El profesorado puede crear competiciones entre el alumnado de sus grupos (Mi zona → Competiciones).
- Al reabrir el resultado de una carrera se ven las PPM, errores y precisión.

**1.4 · 11–12 dic. 2026**
- Competiciones entre grupos y centros: rondas, salida con cuenta atrás, pantalla pública con los coches,
  podio, clasificación final y descarga en CSV.

**1.3 · 4–8 dic. 2026**
- Avatar por fases: a pie, utilitario y fórmula uno, con colores, pegatinas y mejoras.
- El alumnado elige chica o chico y color de piel en su avatar.
- Lenguaje inclusivo en toda la web.

**1.2 · 4 dic. 2026**
- Motivación: ficha de piloto, carrera, objetivos del grupo, ranking y trofeos.
- Cinco minijuegos de mecanografía, que el profesorado también ve.
- Precisión mínima por grupo, PPM netas y avisos de prácticas anómalas.
- Pantalla propia de «Exámenes» para el alumnado; el profesorado ve sus últimas prácticas.
- Botones «Reiniciar» y «Salir de la práctica».

**1.1 · 4 dic. 2026**
- Exámenes con reloj del servidor y guardado automático; nota de la evaluación y notas a mano.
- Valores de la nota del centro (Administración) y configuración de la nota de cada grupo con simulador.
- Panel del grupo, ficha de cada estudiante, «En clase ahora» en vivo y exportación a Excel.
- Abrir bloques de lecciones a todo el grupo.

**1.0 · 3 dic. 2026**
- Primera versión: entrada con usuario y clave, cursos y grupos, profesorado y alumnado.
- 20 lecciones con teclado español y dedos en pantalla, medidas en directo y guardado sin conexión.
- Textos propios del profesorado y desbloqueo de lecciones.

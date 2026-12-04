# Avatar por fases: peatón → utilitario → fórmula uno — diseño

**Fecha:** 2026-12-04 · **Tamaño:** cambio mediano · **Estado:** pendiente de aprobación del usuario

## Intención

A los alumnos les gusta mucho mejorar el avatar. Queremos que el avatar cuente una historia de progreso ligada al
esfuerzo (nivel de piloto): empiezan a pie, consiguen un coche normal y acaban con un fórmula uno. Cada nivel debe
traer algo nuevo que ponerse.

## Decidido con el usuario

- **Fases por nivel de piloto:** peatón → coche utilitario → fórmula uno. La fase cambia sola al subir de nivel.
- **Colores acumulativos:** cada nivel abre un color nuevo; se puede elegir cualquier color ya abierto, también los
  de fases anteriores.
- **Mejoras del vehículo** (llantas, faros, dorsal, escape; en el F1, alerón y halo) que se ganan por nivel y trofeos.
- **Pegatinas de texto** tipo «Campeón», «Líder»… **sin el nombre del centro**.
- **Galería** de todo lo que hay, con lo cerrado en gris y lo que falta para abrirlo.
- **«Siguiente mejora»** en el inicio con lo que le falta para la próxima pieza o fase.
- **Presentación especial** al cambiar de fase.
- **Orden de las piezas:** primero las disponibles y después las cerradas, de la más fácil a la más difícil (arregla la
  visera con una cerrada entre dos abiertas).

## Decisiones del constructor (revisables)

- **Fases:** peatón niveles 1–4, utilitario 5–11, fórmula uno 12 en adelante. (≈600 XP por hora de práctica; con unas
  3 h semanales se llega al nivel 20 a final de curso.) El vehículo es siempre el de la fase actual: no se puede
  volver al anterior.
- **Colores** (una pieza «Color» que pinta la camiseta del peatón o la carrocería): uno por nivel del 1 al 20.
  1 azul · 2 verde · 3 naranja · 4 rojo · 5 blanco · 6 morado · 7 negro · 8 rosa · 9 plata · 10 turquesa ·
  11 granate · 12 lima · 13 celeste · 14 bronce · 15 carbono · 16 cian · 17 coral · 18 violeta · 19 azul noche ·
  20 dorado. Se conservan los identificadores de los colores actuales (`c-azul`, `c-amarillo` = naranja, `c-dorado`…).
- **Cabeza:** el peatón lleva gorra; con coche, casco. La pieza «Casco» pasa a «Casco / gorra» y pinta las dos.
  La visera solo se ve con casco.
- **Mejoras (nueva parte «Mejoras», una a la vez, como los accesorios actuales):**
  utilitario — llantas deportivas (nivel 6), faros (nivel 8), escape doble (nivel 10), dorsal con su nivel
  (trofeo «Racha de 10»); fórmula uno — alerón (nivel 13), halo (nivel 15), neumáticos de lluvia (trofeo «Limpio 150»).
  Una mejora que no es de la fase actual se guarda pero no se dibuja. Las gafas y la antena actuales siguen.
- **Pegatinas de texto:** «Crack» (nivel 3), «Pro» (nivel 7), «Imparable» (trofeo «Racha de 20»),
  «Líder» (trofeo «Velocista»), «Campeón» (trofeo «Todas las lecciones»), «Leyenda» (nivel 20). Las de dibujo actuales
  siguen.
- **Siguiente mejora:** en la tarjeta del piloto del inicio, «Siguiente: utilitario en el nivel 5 · te faltan 120 XP»
  (o la próxima pieza por nivel), con barra de progreso.
- **Presentación de fase:** al subir de fase, ventana «¡Ya tienes coche!» / «¡Ya tienes un fórmula uno!» con el
  vehículo nuevo grande y aplausos; sale una vez (como las celebraciones de ahora).
- **Galería:** la página «Avatar» enseña las tres fases arriba (la actual marcada, las siguientes en gris con
  «Nivel 5», «Nivel 12») y cada parte con sus piezas ordenadas; las cerradas dicen cómo se abren.
- **Alumnos actuales:** no se migra nada. El nivel decide la fase; las piezas guardadas que ya no estén abiertas
  vuelven a la de por defecto, como ahora.

## Enfoques

1. **Fase calculada con el nivel + piezas en el JSON actual** — elegido: no toca la base de datos (`avatars.config`
   ya es JSON libre), sigue el patrón de «todo se recalcula» y vale para el pasado.
2. Guardar la fase en la base de datos — descartado: habría que actualizarla al subir de nivel y podría desincronizarse.
3. Camino fijo (cada nivel un aspecto) — descartado por el usuario: quita la personalización.

## Dónde se ve

Página «Avatar», tarjeta del piloto del inicio (cabeza), carrera (vehículo), ficha del alumno del profesor. El
fantasma de los minijuegos sigue siendo un coche gris genérico.

## No objetivos

Animaciones complejas, avatares de los compañeros en el ranking, nombre del centro en el avatar.

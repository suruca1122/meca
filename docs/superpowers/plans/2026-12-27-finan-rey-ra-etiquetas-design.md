# Etiquetas de RA y CE y buscador por currículo en la página de Bloques: diseño corto

**Qué y por qué.** En la página donde el profesorado abre y cierra los ejercicios de su grupo, cada ejercicio lleva al lado de dónde sale en el BOE del módulo del grupo, por ejemplo «OAGT-RA1: c, d». Así se ve qué parte del currículo trabaja cada ejercicio. Si el tema no es propio del módulo (las rentas en OAGT, por ejemplo), no se pone nada. Solo se ven las del módulo del grupo.

**Dónde.**
- La página de Bloques de cada grupo, con el módulo del grupo.
- La página del administrador con los valores del centro, con el módulo elegido arriba.
- El alumnado no ve nada de esto.

**La tabla** (aprobada por la responsable; sale del informe de cobertura de diciembre):

| Tema | OAGT | PIAC | GF |
|---|---|---|---|
| Presupuesto de tesorería | RA1: b, f | RA5: a · RA7: e | RA6: a |
| Capitalización y descuento | RA3: a, b, c, d, e | RA5: d | RA3: b |
| Remesas y efectos devueltos | RA3: f · RA4: b | RA5: e, f | RA3: b, c |
| Liquidación de cuentas | RA4: a | — | RA3: b, c |
| Conciliación bancaria | RA1: e | RA7: d | — |
| Libro de caja y arqueo | RA1: c, d | RA7: c | — |
| Rentas | — | — | RA3: b |
| Préstamos | RA2: h · RA3: e · RA4: c, d, e, f, g, h | — | RA3: b, c, f |

**Cómo se ve.** Una etiqueta pequeña junto al título del ejercicio: «OAGT-RA3: f · RA4: b». Con varios RA, el módulo va una vez y los RA se separan con « · ».

**Enfoques.**
- *En cada ejercicio* (elegido): un bloque mezcla temas de RA distintos (la caja, la conciliación y la liquidación están en «Liquidación de cuentas»; las remesas, en «Capitalización y descuento»), así que la etiqueta va en cada ejercicio.
- *En el título del bloque*: más limpio, pero juntaría RA de temas distintos y no diría cuál es cuál.
- *En la base de datos, editable*: no hace falta; la tabla es del BOE y cambia poco. Va en el código.

**Buscador por currículo** (añadido después, aprobado por la responsable). Encima de los bloques:

```
Buscar por currículo
RA: [RA1 ▾]   CE: [Todos ▾]

RA1. Aplica métodos de control de tesorería describiendo las fases del mismo.
  a) Se ha descrito la función y los métodos…          sin ejercicios
  b) Se han diferenciado los flujos de entrada…        2 ejercicios
  …
6 ejercicios · [Abrir estos] [Cerrar estos] [Quitar filtro]
```

- **RA:** el desplegable trae solo los RA del módulo que tienen algún ejercicio: OAGT RA1 a RA4, PIAC RA5 y RA7, GF RA3 y RA6. Empieza en «Todos los RA», que es la vista de siempre.
- **CE:** «Todos» y las letras del RA elegido que tienen ejercicios.
- **Texto oficial:** con un RA elegido sale su texto literal del BOE y la lista de todos sus CE, también literales.
  - Cada CE dice cuántos ejercicios tiene («1 ejercicio», «4 ejercicios»); los que no tienen ninguno salen en gris con «sin ejercicios».
  - Pulsar un CE con ejercicios de la lista lo elige en el desplegable.
  - Con un CE elegido, la lista se queda solo con ese CE.
- **Filtrado:**
  - Con un RA elegido se esconden los ejercicios que no son de ese RA (y CE), y los bloques que se quedan vacíos.
  - Las casillas siguen abriendo y cerrando cada ejercicio.
  - «Abrir estos» y «Cerrar estos» actúan solo sobre los ejercicios que se ven.
  - Mientras hay filtro, no se ven «Abrir todo el bloque» y «Cerrar todo».
  - Los ajustes de cada bloque (meses, opciones de las rentas…) no se tocan.
- **«Quitar filtro»** vuelve a «Todos los RA».
- **Las etiquetas** de cada ejercicio son botones: al pulsar una, el buscador elige ese RA (el primero, si la etiqueta tiene varios) y la página sube hasta el buscador.
- **El filtro no se guarda:** al volver a la página empieza sin filtro.
- **Valores del centro:** el administrador tiene el mismo buscador, con el módulo elegido arriba.

**Fuentes de los textos** (literales; los textos legales no tienen derechos de autor, artículo 13 de la Ley de Propiedad Intelectual):
- OAGT: Real Decreto 1631/2009, BOE-A-2009-19148, módulo 0448.
- PIAC y GF: Real Decreto 1584/2011, BOE-A-2011-19533, módulos 0650 y 0653.

Se guardan solo los RA que tienen ejercicios, con todos sus CE: OAGT RA1 (a–i), RA2 (a–j), RA3 (a–g), RA4 (a–i); PIAC RA5 (a–f), RA7 (a–j); GF RA3 (a–i), RA6 (a–h).

**Fuera.** No se edita desde la aplicación; no aparece en el alumnado, los exámenes ni los informes.

**Para quien lo construya.** Cada ejercicio se asigna a un tema por su id. Todo ejercicio del catálogo tiene tema, y una prueba lo comprueba.

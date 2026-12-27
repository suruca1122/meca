# Etiquetas de RA y CE en la página de Bloques: diseño corto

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

**Fuera.** No se edita desde la aplicación; no aparece en el alumnado, los exámenes ni los informes.

**Para quien lo construya.** Cada ejercicio se asigna a un tema por su id. Todo ejercicio del catálogo tiene tema, y una prueba lo comprueba.

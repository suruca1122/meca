# Instalar Meca-Rey (gratis)

Esta guía es para la persona que instala el programa en el centro. No hace falta saber programar, pero sí seguir los pasos en orden. Se tarda alrededor de una hora la primera vez.

Meca-Rey usa dos servicios gratuitos:

- **Supabase**: guarda los datos y las cuentas. El servidor está en Frankfurt (Unión Europea).
- **Cloudflare Pages**: publica la página web a la que entran el profesorado y el alumnado.

Necesitas:

- un ordenador con **Node.js 22** instalado (https://nodejs.org);
- una cuenta de **GitHub** con acceso al repositorio `suruca1122/meca`;
- una cuenta del centro para Supabase y otra para Cloudflare. Pueden ser la misma dirección de correo.

---

## 1. Descargar el programa

En una terminal:

```bash
git clone https://github.com/suruca1122/meca.git
cd meca
npm install
```

## 2. Crear el proyecto en Supabase

1. Entra en https://supabase.com y crea una cuenta (plan **Free**).
2. Pulsa **New project**:
   - **Name:** `meca-rey`.
   - **Database password:** inventa una clave larga y guárdala en un sitio seguro.
   - **Region:** **Central EU (Frankfurt)**.
3. Espera a que el proyecto esté listo (un par de minutos).
4. Apunta estos tres datos de **Project Settings → API**:
   - **Project URL** (algo como `https://abcd1234.supabase.co`);
   - la clave **anon / public**;
   - la clave **service_role**. Es la clave maestra: **no la compartas con nadie ni la pegues en ningún sitio público.**
5. Apunta también el **Reference ID** del proyecto, que está en **Project Settings → General**.
6. **Desactiva el registro público:** en **Authentication → Sign In / Providers**, apaga **Allow new users to sign up** y guarda. En Meca-Rey nadie se registra por su cuenta: las cuentas las crean Administración y el profesorado.

## 3. Preparar la base de datos y las funciones

En la terminal, dentro de la carpeta `meca`:

```bash
npx supabase login
npx supabase link --project-ref <REFERENCE_ID>
npx supabase db push
npx supabase functions deploy create-user
npx supabase functions deploy reset-password
npx supabase functions deploy set-active
npx supabase functions deploy exam-start
npx supabase functions deploy exam-submit
```

- `login` abre el navegador para que entres en tu cuenta de Supabase.
- `link` te pedirá la clave de la base de datos del paso 2.
- `db push` crea las tablas y los permisos.
- Las órdenes `functions deploy` suben las funciones del servidor: las tres primeras crean cuentas y cambian claves; `exam-start` y `exam-submit` empiezan y corrigen los exámenes con el reloj del servidor.

## 4. Crear la primera cuenta de administración

Cambia `admin` y el nombre por los que quieras usar:

```bash
SUPABASE_URL=<PROJECT_URL> SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE> npx tsx scripts/create-admin.ts admin "Nombre Apellidos"
```

En Windows (PowerShell):

```powershell
$env:SUPABASE_URL="<PROJECT_URL>"; $env:SUPABASE_SERVICE_ROLE_KEY="<SERVICE_ROLE>"; npx tsx scripts/create-admin.ts admin "Nombre Apellidos"
```

La orden muestra el usuario y la clave de la cuenta de administración. **Apúntala: no se vuelve a mostrar.** Puedes repetir esta orden para crear más cuentas de administración.

### 4 bis. Antes de los primeros exámenes, revisa los valores de la nota del centro

Entra con la cuenta de administración y pulsa **Valores de la nota**. Para cada nivel (FP Básica, Grado Medio y Grado Superior) verás, en cada evaluación, las pulsaciones por minuto que se piden para cada nota y los errores que no restan, además de lo que resta cada error de más.

- Vienen con los valores del programa. Cámbialos si el departamento usa otros y pulsa **Guardar para todo el centro**.
- La tarjeta **Progresividad** avisa si una nota pide menos que la anterior, o una evaluación o un nivel menos que el anterior.
- Los grupos nuevos empiezan con estos valores. Cada docente puede cambiarlos para su grupo en **Configuración de la nota**.
- Para llevar los valores nuevos a grupos que ya existen, usa **Aplicar a grupos que ya existen**. Los grupos cuyo docente los ha cambiado aparecen como «Cambiado por docente» y no se marcan solos.
- La nota de un examen solo la ve el profesorado, salvo que decida mostrarla al alumnado en ese examen.

### 4 ter. Al empezar el curso: fechas de las evaluaciones

Cada docente, en su grupo, abre **Configuración de la nota** y, en cada evaluación, rellena **Empieza** y **Termina** en el apartado «Fechas de la Nª evaluación». Con las fechas, el programa sabe qué evaluación está en curso: la usa el panel del grupo, la nota estimada y la exportación a Excel. Si dos evaluaciones se pisan, avisa, pero deja guardar.

Sin fechas, el programa toma la 1ª evaluación como la actual.

### 4 quater. Panel del grupo, «En clase ahora» y Excel

- **Estudiantes y progreso** (al entrar en un grupo): resumen del grupo (media del último examen, aprobados, PPM media y quién lleva 7 días sin practicar) y una fila por estudiante con su estado: «Al día», «Estancado», «No practica» o «Falta examen». Al pulsar el nombre se abre su ficha; desde ella, **Ver examen corregido e historial completo** lleva a la ficha completa.
- **En clase ahora**: lo que hace cada estudiante en este momento (lección y ejercicio, PPM, precisión, avisos como «sin escribir desde hace 4 minutos» o «¡Nuevo récord personal!»). Sirve en el aula y cuando practican en casa.
- **Abrir bloques al grupo** (botón del panel): abre a todo el alumnado del grupo las lecciones hasta el bloque que elijas, aunque no hayan superado las anteriores. Vale también para quien se dé de alta después. Solo deja abrir más, nunca cerrar. Para adelantar a un solo estudiante sigue estando **Abrir lecciones** en su fila; cada estudiante tiene abierto lo que llegue más lejos.
- **Exportar a Excel** (botón del panel): eliges la evaluación y baja un archivo con dos hojas, «Notas» y «Práctica». Las notas van como números, para poder calcular con ellas.

**Cuánto gasta «En clase ahora» del plan gratuito.** El alumnado solo envía su estado mientras alguien del profesorado o de Administración tiene abierta esa vista del grupo: un mensaje pequeño cada 10 segundos por estudiante, y otro al empezar o terminar un ejercicio. Una clase de 25 estudiantes mirada durante una hora son unos 20.000 mensajes (Supabase cuenta cada mensaje al enviarse y al recibirse). El plan gratuito incluye 2 millones de mensajes al mes y 200 conexiones a la vez: unas 100 horas de clase mirada al mes, o unas 5 al día lectivo. Si el centro se acerca al límite, basta con cerrar «En clase ahora» cuando no se use. Si nadie mira, no se gasta nada. Los mensajes en vivo no se guardan.

**Opcional, más seguridad en Realtime.** En Supabase, en **Project Settings → Realtime**, desactiva **Allow public access** (canales solo privados). Meca-Rey solo usa canales privados, protegidos con los permisos de cada grupo, así que no se pierde nada. Aun sin activarlo, un canal público con el mismo nombre no recibe los mensajes de la clase.

### 4 quinquies. Motivación: piloto, carrera, trofeos y objetivos

Nada de esto cuenta para la nota: solo anima a practicar.

- **Piloto y experiencia (XP).** Cada práctica da XP según los minutos (hasta 30 por práctica) y la precisión, y 50 XP más si se bate la propia marca. Con los XP sube de nivel. La **racha** cuenta los días seguidos practicando.
- **La carrera.** El coche de cada estudiante avanza del 0 al 10 según la nota estimada de su mejor práctica en la evaluación actual, con la configuración de la nota del grupo. La pantalla recuerda que la nota la ponen los exámenes.
- **Trofeos.** 37 automáticos (3 de minijuegos y 4 de PPM netas: 75, 100, 125 y 150); los demás son de lecciones, velocidad, rachas, horas, precisión, aprobar un examen con la nota visible… Además, los que el profesorado pone como premio.
- **Avatar por fases.** Según el nivel de piloto: peatón (niveles 1–4), coche utilitario (5–11) y fórmula uno (12 en
  adelante); al cambiar de fase sale una presentación especial. Cada nivel del 1 al 20 abre un color (el dorado, en el
  20) y se puede elegir cualquiera ya abierto. Además: casco o gorra, mejoras del vehículo (llantas, faros, escape,
  dorsal; alerón, halo, neumáticos de lluvia), pegatinas («Crack», «Pro», «Líder», «Imparable», «Campeón», «Leyenda»…),
  accesorios, visera y estela. Las piezas se abren con el nivel, con trofeos o como premio de un objetivo. En el inicio,
  la tarjeta del piloto dice cuál es la siguiente mejora y cuánta XP falta.
- **Objetivos y premios** (menú del grupo): el profesorado crea objetivos con fecha (practicar N minutos, llegar a N PPM o terminar hasta la lección N) y elige el premio: XP, un trofeo con nombre o una pieza de avatar. Ve quién los ha conseguido.
- **Ajustes del grupo** (menú del grupo): comparación en la clase (sin comparación, ranking de PPM o ranking de mejora semanal, que es el recomendado) y si se ven los coches de los compañeros. Los compañeros aparecen con nombre e inicial del apellido.
- **Celebraciones.** Al conseguir algo sale confeti y suenan aplausos. Cada estudiante puede quitar el sonido; si el ordenador tiene activado «reducir movimiento», no hay confeti.

### 4 sexies. Minijuegos

Menú del estudiante → **Juegos**. Usan solo las teclas de las lecciones que tiene abiertas (también las abiertas al grupo). No cuentan para la nota, la carrera ni el tiempo practicado.

- **Letra a letra:** sale una tecla en grande y hay que pulsarla; cada vez hay menos tiempo. Tres fallos y se acaba.
- **Lluvia de palabras:** las palabras caen cada vez más deprisa; tres vidas.
- **Defiende la base:** oleadas de invasores con palabras; la base tiene tres escudos.
- **Duelo contra el fantasma:** una frase contra un coche que va a la velocidad del récord de quien juega en este juego (la primera vez, a su mejor PPM de práctica).
- **La oficina:** documentos de oficina («Factura 245 de mayo»…) que se amontonan; se abre con la lección 8 (números) y los símbolos @ € % / aparecen con la 9.

Cada partida de 5 segundos o más se guarda y da 5 XP por minuto (hasta 25) y 20 más si bate el récord de ese juego, con un **máximo de 100 XP al día** en juegos. En la tarjeta de cada juego se ve el récord propio y, si el grupo no tiene «Sin comparación», el top 5 del grupo en la evaluación. «Esc» pausa la partida.

El profesorado ve «Minijuego: <juego>» en **En clase ahora**, y en la ficha del estudiante, las partidas y el tiempo jugando en la evaluación.

### 4 septies. Precisión mínima, PPM netas y prácticas anómalas

- **Precisión mínima** (por defecto 90 %): se cambia en «Ajustes del grupo», entre el 80 % y el 98 %. Sirve para
  superar un ejercicio de lección y para que una práctica cuente. Una práctica por debajo se guarda y el profesorado la
  ve, pero **no cuenta** para la mejor marca, la carrera, el ranking, los trofeos, la XP, la racha, los objetivos ni
  las estadísticas del panel. Al acabar, sale un mensaje que se lo explica.
- Como todo se vuelve a calcular, **cambiar el mínimo afecta también a las prácticas pasadas**: subirlo puede quitar
  trofeos y récords ya conseguidos.
- **PPM netas** = (pulsaciones − 5 × errores) por minuto, nunca menos de 0. Combinan rapidez y precisión; se ven junto
  a las PPM de siempre en la práctica, en el resultado, en las últimas prácticas del estudiante y en su ficha.
- **Práctica anómala:** 250 PPM o más con menos del 70 % de precisión, o 600 PPM o más. Se avisa en rojo: etiqueta
  «Revisar prácticas» en la tabla del grupo, recuadro y filas marcadas «Revisar» en la ficha del estudiante y aviso en
  «En clase ahora» mientras escribe así.
- Los exámenes y los minijuegos no cambian.

### 4 septies bis. Lecciones: 8 ejercicios, velocidad mínima, enhorabuena y consejos

- Cada una de las 20 lecciones tiene **8 ejercicios**. Los de siempre siguen en su sitio (del 1 al 4 en las lecciones
  1–9 y del 1 al 3 en las 10–20); los nuevos van detrás.
- **Lo ya superado se respeta:** una lección superada antes de este cambio, con sus ejercicios de entonces, sigue
  superada y las siguientes siguen abiertas. Lo hecho antes del cambio no necesita velocidad mínima.
- **Velocidad mínima para superar ejercicios** («Ajustes del grupo»):
  - «La del 5 de la evaluación» (por defecto): las PPM que dan un 5 en la evaluación en curso del grupo. Cada práctica
    se compara con la evaluación en que se hizo, así que lo superado en la 1ª no se pierde cuando el 5 sube en la 2ª.
    Si el grupo no tiene evaluaciones con fechas, se usa la 1ª.
  - «Un número fijo», entre 10 y 400 PPM.
  - «Sin mínimo»: basta con la precisión, como antes.
  - Solo sirve para superar los ejercicios de las lecciones. Una práctica más lenta sigue sumando XP, racha, trofeos y
    estadísticas si llega a la precisión mínima.
- Antes de empezar, el ejercicio dice qué hace falta («Para superarlo: 90 % de precisión y 80 PPM»). Si no se llega a la
  velocidad, el resultado lo explica con las PPM conseguidas y da un consejo.
- Al superar una lección sale una **enhorabuena** con la mejor marca, la precisión media, lo que enseña la siguiente
  lección y el botón para empezarla.
- Si una lección **se resiste** (5 intentos o más sin superar su ejercicio y la lección sin superar), el resultado y el
  mapa de lecciones muestran «Consejos para esta lección»: consejos de esa lección, las teclas que más se fallan en ella
  y, si hay datos, el botón «Practicar mis teclas difíciles».

### 4 octies. Protección de datos: estudiantes solo con su nombre

- Al dar de alta a un estudiante, el campo es «Nombre»: escribe **solo el nombre, sin apellidos**. Si hay dos con el mismo
  nombre en el grupo, añade la inicial del apellido («Lucía G.»). La aplicación avisa (sin impedirlo) si parece que se
  han escrito apellidos o si el nombre ya está en el grupo.
- Para el alumnado dado de alta antes con nombre y apellidos: botón **«Cambiar nombre»** en la tabla del grupo o en su
  ficha. El usuario para entrar no cambia. Cada docente cambia los de su alumnado; Administración, cualquiera.

### 4 nonies. Competiciones entre grupos y centros

Administración las crea en **Administración → Competiciones** y ve todas, con quién creó cada una.
El profesorado también puede crearlas, solo entre el alumnado de sus propios grupos, en **Mi zona →
Competiciones**: allí ve solo las suyas, y en lugar de «Grupos y centros» elige entre sus grupos (no se escribe
centro). El resto funciona igual.

1. **+ Nueva competición**: ponle nombre. Cada competición tiene un código de pantalla de 6 letras y un enlace del tipo `https://<tu-web>/pantalla/<código>`. El enlace no pide sesión: se abre en el proyector o en el ordenador de cada centro, y sirve para toda la competición («Copiar enlace»).
2. **Grupos y centros**: añade los grupos que participan y escribe el nombre de su centro (es lo que se ve en la pantalla). Pulsa «Guardar grupos».
3. **Inscritos**: marca quién compite y pulsa «Guardar inscritos».
4. **+ Añadir ronda**: nombre, duración (1, 2, 3 o 5 minutos), texto (lección de serie o un texto propio de examen) y participantes, de 2 a 50 por ronda. Los atajos «Todos los inscritos», «Los que no han corrido todavía» y «Los N primeros de la ronda…» ayudan a montar eliminatorias y finales.
5. El alumnado ve el aviso «Competición: …» en su inicio, pulsa «Entrar» y espera.
6. **Dar la salida**: empieza una cuenta atrás de 10 segundos en todas las pantallas a la vez (la del público y las del alumnado). Si algo falla, «Anular salida» funciona mientras dura la cuenta atrás.
7. Gana quien más **PPM netas** consigue (cada error resta 5 pulsaciones). La pantalla muestra los coches de fórmula uno avanzando, y al acabar, el podio de la ronda.
8. En **Resultado** se elige cómo se decide: «La última ronda decide» o «La mejor marca de cada estudiante». «Terminar competición» muestra la clasificación final en la pantalla. Cada ronda y la clasificación final se pueden descargar en CSV o imprimir.

Si se ve a alguien haciendo trampa, «Descalificar» (con un motivo) lo quita de la clasificación; «Readmitir» lo devuelve.

## 5. Publicar la web en Cloudflare Pages

La web está publicada en **https://meca-rey.pages.dev**. La dirección anterior, https://mecarey.pages.dev,
solo redirige a la nueva (lo hace la misma tarea de GitHub). GitHub la compila y la sube a Cloudflare Pages cada vez
que cambia la rama `main` (tarea `.github/workflows/publicar-pages.yml`). Para montarlo desde cero:

1. Entra en https://dash.cloudflare.com y crea una cuenta (plan gratuito).
2. Crea el proyecto de Pages (vacío). El panel nuevo de Cloudflare ya no ofrece Pages en **Workers y Pages →
   Crear aplicación** (por ahí solo se crean Workers, con dirección `.workers.dev`), así que se crea con Wrangler:

   ```bash
   CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npx wrangler pages project create meca-rey --production-branch main
   ```

   El nombre del proyecto da la dirección: `meca-rey` → `https://meca-rey.pages.dev`.
3. Crea un token en Cloudflare: **Mi perfil → Tokens de la API → Crear token → Empezar desde cero (Custom)**,
   con un solo permiso: **Cuenta · Cloudflare Pages · Editar**, y en recursos, tu cuenta.
4. Guarda el token en GitHub: en el repositorio, **Settings → Secrets and variables → Actions → New repository
   secret**, con el nombre `CLOUDFLARE_API_TOKEN`. El token no se vuelve a ver; si caduca, crea otro y
   sustitúyelo aquí.
5. Si usas otro proyecto de Supabase u otra cuenta de Cloudflare, cambia en `publicar-pages.yml` los valores de
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (la clave anon / public del paso 2), `CLOUDFLARE_ACCOUNT_ID` y
   los dos `--project-name`. **Nunca** pongas ahí la clave service_role.
6. Sube el cambio a `main`. En la pestaña **Actions** de GitHub aparece «Publicar en Cloudflare Pages»; con el
   tick verde, la web ya está publicada (unos 2 minutos). También se puede lanzar a mano con **Run workflow**.
7. En Supabase, **Authentication → URL Configuration**, pon `https://meca-rey.pages.dev` en **Site URL** y
   `https://meca-rey.pages.dev/**` en **Redirect URLs**.
8. Entra con la cuenta de administración, crea el curso escolar y da de alta al profesorado.

### 5 bis. Dirección antigua (Worker)

Hasta diciembre de 2026 la web estaba en `https://meca-rey.meca-rey.workers.dev`, publicada como Worker con
`./scripts/deploy-cloudflare.sh`. Ese Worker se ha borrado y esa dirección ya no funciona: usa siempre
https://meca-rey.pages.dev. El script sigue en el repositorio por si algún día se quisiera volver a publicar
como Worker, pero crearía de nuevo una dirección `.workers.dev`.

## 5 ter. Actualizar Meca-Rey a una versión nueva

Cuando haya cambios nuevos en el repositorio:

1. Descarga los cambios: `git pull`.
2. **Aplica las migraciones nuevas de la base de datos.** Crea un token personal en Supabase
   (**Account → Access Tokens → Generate new token**) y ejecuta, cambiando `<REFERENCE_ID>` por el del paso 2:

   ```bash
   SUPABASE_ACCESS_TOKEN=... node scripts/supabase-apply.mjs <REFERENCE_ID> --dry-run   # solo lista lo que falta
   SUPABASE_ACCESS_TOKEN=... node scripts/supabase-apply.mjs <REFERENCE_ID>             # lo aplica
   ```

   El script mira qué migraciones tiene ya el proyecto y aplica, en orden, solo las que faltan. Cada una
   se aplica entera o no se aplica. Si ya están todas, lo dice y no hace nada.
3. Si alguna función del servidor ha cambiado, vuelve a subirla con `npx supabase functions deploy <nombre>`.
4. La web se publica sola al subir los cambios a `main` (ver apartado 5). Compruébalo en la pestaña
   **Actions** de GitHub.

## 6. Si Supabase pausa el proyecto

En el plan gratuito, si nadie entra en Meca-Rey durante 7 días (por ejemplo en verano), Supabase pausa el proyecto. **No se pierde nada.** Para reactivarlo:

1. Entra en https://supabase.com con la cuenta del centro.
2. Abre el proyecto `meca-rey`.
3. Pulsa **Restore project** y espera unos minutos.

## 7. Copias de seguridad

El plan gratuito no guarda copias que se puedan descargar. Más adelante Administración tendrá un botón «Exportar todo». Úsalo al final de cada evaluación.

---

## Para quien programa: pruebas en local

Necesitas Docker en marcha.

```bash
npx supabase start            # base de datos, cuentas, API y Realtime en local
npx supabase functions serve  # en otra terminal: funciones del servidor
npm test                      # pruebas unitarias
npm run test:db               # permisos y reglas de la base de datos (pgTAP)
npm run test:integration      # funciones y datos contra la pila local
npm run e2e                   # recorrido completo en el navegador
```

Las pruebas de integración y la prueba completa **vacían la base de datos local** antes de empezar. Se niegan a ejecutarse contra una base de datos que no sea local.

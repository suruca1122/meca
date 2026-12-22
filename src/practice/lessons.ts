// Lecciones de serie (apartado 4.1 de la spec). Cada lección añade teclas; una prueba garantiza
// que sus ejercicios solo usan las teclas enseñadas hasta ese momento.
import { TYPEABLE } from './chars';
import { MORE_EXERCISES } from './lessonsMore';

export type Exercise = { title: string; text: string };
export type Lesson = { number: number; title: string; description: string; newKeys: string; exercises: Exercise[] };

/** Precisión mínima para dar por superado un ejercicio. */
export const PASS_ACCURACY = 0.9;

const LOWER_1_4 = 'asdfjklñghqwertyuiopzxcvbnm';

/** Las lecciones con sus ejercicios de siempre (no se tocan: el historial depende de su posición). */
const BASE: Lesson[] = [
  {
    number: 1,
    title: 'Fila guía',
    description: 'Coloca los dedos en a s d f y j k l ñ. Los pulgares descansan en la barra espaciadora.',
    newKeys: 'asdfjklñ',
    exercises: [
      { title: 'Dedos en su sitio', text: 'asdf ñlkj asdf ñlkj fdsa jklñ fdsa jklñ asdf jklñ asdf jklñ fdsa ñlkj fdsa ñlkj' },
      { title: 'Parejas de teclas', text: 'aa ss dd ff jj kk ll ññ as df jk lñ sa fd kj ñl ad sf jl kñ da fs lj ñk' },
      { title: 'Primeras palabras', text: 'da las sala salsa falda faldas asa asas ala alas da las sala salsa falda alfalfa' },
      { title: 'Repaso de la fila guía', text: 'las alas da sala salsa ala falda asa jaja ñaña kaka lada fajas sala las faldas da alas' },
    ],
  },
  {
    number: 2,
    title: 'Fila guía completa',
    description: 'Añade la g con el índice izquierdo y la h con el índice derecho.',
    newKeys: 'gh',
    exercises: [
      { title: 'Índices hacia el centro', text: 'fgf jhj fgf jhj gf hj fg jh ggg hhh fgfg jhjh gaga haha gh hg fghj jhgf' },
      { title: 'Palabras con g y h', text: 'gas gafas gala galas hada hadas haga halla falla fallas llaga algas salga hallas' },
      { title: 'Más palabras', text: 'la gala da las gafas haga la salsa falla la llaga las hadas halla las algas salga' },
      { title: 'Repaso', text: 'hallas las gafas da la gala las hadas salga la salsa haga falla las algas da la llaga' },
    ],
  },
  {
    number: 3,
    title: 'Fila superior',
    description: 'Sube los dedos a q w e r t y u i o p y vuelve siempre a la fila guía.',
    newKeys: 'qwertyuiop',
    exercises: [
      { title: 'Subir y volver', text: 'aqa sws ded frf ftf jyj juj kik lol ñpñ qwer tyui op poiu ytre wq frf juj ded kik' },
      { title: 'Palabras de la fila superior', text: 'que te sea tu teta pie pies pared tarde letra papel folio folios tarea tareas resto ruta' },
      { title: 'Palabras de oficina', text: 'hoja hojas lista listas datos pedido pedidos pago papel folio sello sellos total grapa' },
      { title: 'Frase sin pausas', text: 'la sede pide la lista de pedidos y la hoja de datos de ayer para la tarde' },
    ],
  },
  {
    number: 4,
    title: 'Fila inferior',
    description: 'Baja los dedos a z x c v b n m. Ya puedes escribir cualquier palabra sin tildes.',
    newKeys: 'zxcvbnm',
    exercises: [
      { title: 'Bajar y volver', text: 'aza sxs dcd fvf fbf jnj jmj zx cv bn nm mn bv cx xz zxcv bnm mnbv cxz' },
      { title: 'Palabras de la fila inferior', text: 'banco cambio cuenta nombre marca compra ventas cliente zona mano mesa caja vez cobro' },
      { title: 'Palabras de trabajo', text: 'empresa factura documento oficina horario mensaje correo informe plazo carpeta sobre' },
      { title: 'Frase completa', text: 'manda la factura a la clientela y guarda una copia en la carpeta de ventas del mes de marzo' },
    ],
  },
  {
    number: 5,
    title: 'Mayúsculas',
    description: 'Pulsa la tecla de mayúsculas del lado contrario al de la letra: si la letra es de la mano izquierda, usa la mayúscula derecha.',
    newKeys: LOWER_1_4.toUpperCase(),
    exercises: [
      { title: 'Nombres propios', text: 'Ana Luis Carmen Pedro Lucas Javier Elena Pablo Sara Diego Marta Hugo Laura Daniel Irene' },
      { title: 'Ciudades', text: 'Madrid Sevilla Valencia Bilbao Toledo Zaragoza Granada Murcia Oviedo Burgos Cuenca Soria' },
      { title: 'Empresas y departamentos', text: 'Departamento de Ventas Servicio de Compras Recursos Humanos Contabilidad General Archivo Central' },
      { title: 'Frases con mayúscula inicial', text: 'La junta del lunes en Madrid es con la directora de Ventas y el equipo de Compras de Toledo' },
    ],
  },
  {
    number: 6,
    title: 'Tildes y diéresis',
    description: 'Pulsa primero la tecla de la tilde (a la derecha de la ñ) y después la vocal. Para la diéresis, la misma tecla con mayúsculas.',
    newKeys: 'áéíóúüÁÉÍÓÚÜ',
    exercises: [
      { title: 'Vocales con tilde', text: 'á é í ó ú á é í ó ú ü ü Á É Í Ó Ú más café día está también así allí aquí según' },
      { title: 'Palabras de oficina', text: 'número teléfono línea código reunión gestión dirección información página fácil rápido último' },
      { title: 'Diéresis', text: 'pingüino vergüenza bilingüe cigüeña antigüedad lingüística pingüinos desagüe agüero Güell' },
      { title: 'Frase con tildes', text: 'El próximo miércoles habrá una reunión en la sala de dirección para revisar el último informe' },
    ],
  },
  {
    number: 7,
    title: 'Signos de puntuación',
    description: 'Coma, punto, punto y coma, dos puntos, guion, comillas y los signos de apertura ¿ y ¡. Intro cambia de línea.',
    newKeys: ',.;:¿?¡!"-\n',
    exercises: [
      { title: 'Coma y punto', text: 'Hola, Ana. Gracias, Luis. Buenos días, señora García. Un saludo, el equipo de ventas.' },
      { title: 'Preguntas y exclamaciones', text: '¿Has enviado la factura? ¡Muy bien! ¿Cuándo llega el pedido? ¡Gracias por avisar!' },
      { title: 'Punto y coma, dos puntos y guion', text: 'Material: folios, sobres y sellos; carpetas para el archivo. Horario de mañana-tarde.' },
      { title: 'Comillas y cambio de línea', text: 'Asunto: "Reunión de equipo"\nHola a todo el equipo:\nLa reunión será en la sala grande.\nUn saludo.' },
    ],
  },
  {
    number: 8,
    title: 'Números',
    description: 'La fila de los números se alcanza estirando los dedos desde la fila superior.',
    newKeys: '0123456789',
    exercises: [
      { title: 'Del 1 al 0', text: '1 2 3 4 5 6 7 8 9 0 12 34 56 78 90 10 20 30 40 50 60 70 80 90 100 250 500 1000' },
      { title: 'Fechas y horas', text: 'El 15 de marzo a las 10:30. El 2 de junio a las 9:00. El 21 de octubre a las 18:45.' },
      { title: 'Cantidades', text: 'Pedido 2048: 12 cajas, 250 sobres y 1500 folios. Albarán 731: 4 sillas y 2 mesas.' },
      { title: 'Teléfonos y códigos', text: 'Llame al 941 234 567 o al 600 112 233. Código postal 26001. Expediente 2026-0417.' },
    ],
  },
  {
    number: 9,
    title: 'Símbolos de oficina',
    description: 'La arroba y el euro se escriben con AltGr; el tanto por ciento y la barra, con mayúsculas.',
    newKeys: '@€%/',
    exercises: [
      { title: 'Arroba y euro', text: 'ventas@empresa.es compras@empresa.es 25 € 120 € 9,95 € info@ayuntamiento.es 300 €' },
      { title: 'Tanto por ciento y barra', text: 'IVA del 21 %, descuento del 10 % y recargo del 5 %. Fecha 12/03/2026. Ref. A/2026/15.' },
      { title: 'Todo junto', text: 'Factura 45/2026: 250 € más el 21 % de IVA. Enviar a contabilidad@empresa.es antes del 30/04.' },
      { title: 'Datos de contacto', text: 'Contacto: Marta Ruiz, marta.ruiz@empresa.es, tel. 941 555 010. Comisión del 3 % sobre 1.200 €.' },
    ],
  },
  {
    number: 10,
    title: 'Palabras frecuentes',
    description: 'Palabras que aparecen todos los días en una oficina. Busca un ritmo constante.',
    newKeys: '',
    exercises: [
      {
        title: 'Documentos',
        text: 'factura albarán presupuesto pedido recibo contrato nómina informe acta circular certificado solicitud instancia expediente registro archivo carpeta sobre sello firma fecha',
      },
      {
        title: 'Personas y lugares',
        text: 'cliente proveedor empleado gerente director secretaria recepción almacén oficina despacho sucursal sede departamento sección mostrador ventanilla sala reunión equipo',
      },
      {
        title: 'Acciones',
        text: 'enviar recibir archivar firmar sellar registrar revisar comprobar calcular facturar cobrar pagar pedir entregar contestar llamar citar anotar guardar imprimir escanear',
      },
    ],
  },
  {
    number: 11,
    title: 'Frases cortas',
    description: 'Frases breves y completas, con su mayúscula y su punto.',
    newKeys: '',
    exercises: [
      {
        title: 'Recados',
        text: 'Ha llamado la empresa proveedora de papel. Mañana traen el pedido a las diez. La impresora de la segunda planta no funciona. Hay que reponer los sobres grandes.',
      },
      {
        title: 'En la recepción',
        text: 'Buenos días, ¿en qué puedo ayudarle? Siéntese, por favor; enseguida le atienden. ¿Tiene cita con la dirección? Le llamaremos en cuanto quede libre. Gracias por esperar.',
      },
      {
        title: 'Avisos breves',
        text: 'El martes cerramos a las tres. Recuerda firmar la hoja de horario. La reunión del jueves se pasa al viernes. Las facturas se entregan antes del día cinco.',
      },
    ],
  },
  {
    number: 12,
    title: 'Frases largas',
    description: 'Frases con varias ideas, comas y números. Mantén la vista en el texto, no en el teclado.',
    newKeys: '',
    exercises: [
      {
        title: 'Organización del trabajo',
        text: 'Para que el archivo funcione bien, cada documento debe guardarse en su carpeta el mismo día en que llega, con la fecha de entrada anotada en la esquina superior derecha y el número de registro que le corresponda.',
      },
      {
        title: 'Atención al cliente',
        text: 'Cuando alguien presenta una queja, conviene escucharle con calma, anotar sus datos y el motivo de la reclamación, y darle un plazo concreto de respuesta, que normalmente no debería superar los diez días hábiles.',
      },
      {
        title: 'Inventario',
        text: 'Al cerrar el trimestre se hace el recuento del almacén: se comprueban las existencias de cada producto, se comparan con las fichas de entrada y salida, y cualquier diferencia se comunica por escrito a la persona responsable de compras.',
      },
    ],
  },
  {
    number: 13,
    title: 'Correos breves',
    description: 'Correos sencillos con saludo, mensaje y despedida. Pulsa Intro para cambiar de línea.',
    newKeys: '',
    exercises: [
      {
        title: 'Confirmar una reunión',
        text: 'Hola, Carmen:\n\nTe confirmo la reunión del jueves a las 10:00 en la sala 2. Llevaré el informe de ventas del trimestre. Si necesitas algo más, dímelo.\n\nUn saludo,\nLuis',
      },
      {
        title: 'Pedir un documento',
        text: 'Buenos días:\n\n¿Podrían enviarme una copia de la factura 2026/145? No la encuentro en nuestro archivo y la necesito para cerrar el mes.\n\nMuchas gracias.\nMarta Ruiz',
      },
      {
        title: 'Avisar de un retraso',
        text: 'Le saludamos:\n\nLe informamos de que su pedido 3021 llegará con dos días de retraso por un problema con el transporte. Sentimos las molestias.\n\nAtentamente,\nServicio de Atención al Cliente',
      },
    ],
  },
  {
    number: 14,
    title: 'Correos profesionales',
    description: 'Correos más completos, con datos de contacto, cifras y un tono formal.',
    newKeys: '',
    exercises: [
      {
        title: 'Solicitud de presupuesto',
        text: 'Estimados señores:\n\nNos ponemos en contacto con ustedes para solicitar un presupuesto de 20 sillas de oficina y 10 mesas de trabajo para nuestra nueva sede. Les agradeceríamos que incluyeran el plazo de entrega y las condiciones de pago.\n\nQuedamos a la espera de su respuesta.\n\nAtentamente,\nElena Martín\nDepartamento de Compras\ncompras@ejemplo.es',
      },
      {
        title: 'Respuesta a una reclamación',
        text: 'Estimada Sra. García:\n\nHemos recibido su reclamación del 12 de marzo sobre el cobro duplicado de la factura 2026/089. Tras revisarla, le confirmamos que se trata de un error nuestro y que en los próximos cinco días hábiles le devolveremos 145,20 € en la misma cuenta.\n\nLe pedimos disculpas por las molestias.\n\nUn cordial saludo,\nJavier López\nAdministración',
      },
      {
        title: 'Convocatoria interna',
        text: 'Asunto: Formación sobre el nuevo programa de facturación\n\nBuenos días:\n\nEl miércoles 8 de abril, de 9:30 a 12:00, tendrá lugar en la sala de formación una sesión sobre el nuevo programa de facturación. La asistencia es obligatoria para el personal de administración y de ventas.\n\nSi alguien no puede asistir, que avise antes del lunes a rrhh@ejemplo.es.\n\nGracias.',
      },
    ],
  },
  {
    number: 15,
    title: 'Avisos y notas internas',
    description: 'Textos con listas, horarios y normas, como los que se cuelgan en el tablón.',
    newKeys: '',
    exercises: [
      {
        title: 'Horario de verano',
        text: 'AVISO\n\nDel 1 de julio al 31 de agosto el horario de la oficina será de 8:00 a 15:00, de lunes a viernes. La atención al público terminará a las 14:00. Los asuntos urgentes fuera de ese horario se atenderán en el teléfono 941 000 111.',
      },
      {
        title: 'Normas de la sala de reuniones',
        text: 'Normas de uso de la sala de reuniones:\n- Resérvala con al menos un día de antelación.\n- Deja la mesa recogida y las sillas en su sitio.\n- Apaga el proyector y la luz al salir.\n- Si algo no funciona, avisa a recepción.\nGracias por colaborar.',
      },
      {
        title: 'Nota para el equipo',
        text: 'Nota interna\n\nA partir del lunes, todas las facturas de proveedores se registrarán en el programa el mismo día en que lleguen. El original en papel se entregará a contabilidad antes de las 13:00 y se archivará en la carpeta del mes. Así evitaremos los retrasos en los pagos que tuvimos en febrero.',
      },
    ],
  },
  {
    number: 16,
    title: 'Cartas comerciales',
    description: 'Cartas con membrete, fecha, destinatario, cuerpo y firma.',
    newKeys: '',
    exercises: [
      {
        title: 'Carta de presentación de la empresa',
        text: 'Suministros Ebro, S.L.\nAvenida de la Paz, 25\n26004 Logroño\n\nLogroño, 10 de febrero de 2026\n\nLe saludamos:\n\nNos complace presentarle nuestro nuevo catálogo de material de oficina, con más de 2.000 productos y entrega en 24 horas en toda La Rioja. Como cliente habitual, disfrutará de un descuento del 10 % en su primer pedido de este año.\n\nQuedamos a su disposición para cualquier consulta.\n\nAtentamente,\n\nAna Sáenz\nDirectora Comercial',
      },
      {
        title: 'Carta de reclamación a una empresa proveedora',
        text: 'Muebles del Norte, S.A.\nPolígono Cantabria, nave 7\n26009 Logroño\n\nLogroño, 3 de marzo de 2026\n\nAsunto: Pedido n.º 1187 incompleto\n\nMuy señores nuestros:\n\nEl pasado 28 de febrero recibimos el pedido de referencia. Al revisarlo hemos comprobado que faltan 4 de las 12 estanterías solicitadas y que dos de las mesas llegaron con golpes en las patas.\n\nLes rogamos que nos envíen las piezas que faltan y que sustituyan las mesas dañadas en el plazo más breve posible.\n\nAtentamente,\n\nPedro Gil\nResponsable de Compras',
      },
      {
        title: 'Carta de agradecimiento',
        text: 'Logroño, 20 de mayo de 2026\n\nSra. D.ª Lucía Herrera\nGerente de Viajes Rioja\nCalle Portales, 12\n26001 Logroño\n\nEstimada Sra. Herrera:\n\nQueremos agradecerle la atención que su equipo nos prestó en la organización del viaje de empresa del pasado mes de abril. Todo salió según lo previsto y los 35 participantes quedaron muy satisfechos con el alojamiento, los traslados y las visitas.\n\nContaremos de nuevo con ustedes para próximas ocasiones.\n\nReciba un cordial saludo,\n\nJorge Martínez\nDirector de Recursos Humanos',
      },
    ],
  },
  {
    number: 17,
    title: 'Pedidos, albaranes y facturas',
    description: 'Documentos con muchas cifras, importes y referencias. La precisión importa más que la velocidad.',
    newKeys: '',
    exercises: [
      {
        title: 'Hoja de pedido',
        text: 'HOJA DE PEDIDO N.º 2026/0342\nFecha: 14/04/2026\nProveedor: Papelería Central, S.L.\n\n- 20 paquetes de folios A4 de 500 hojas: 3,95 € cada uno.\n- 10 cajas de bolígrafos azules: 6,40 € cada una.\n- 5 archivadores de palanca: 2,75 € cada uno.\n- 2 grapadoras de sobremesa: 12,90 € cada una.\n\nForma de pago: transferencia a 30 días.\nEntrega: almacén de la calle Mayor, 8.',
      },
      {
        title: 'Albarán de entrega',
        text: 'ALBARÁN N.º 7781\nCliente: Gestoría López y Asociados\nDirección de entrega: Calle San Antón, 15, 2.º B, 26002 Logroño\nFecha de entrega: 22/04/2026\n\nReferencia / Descripción / Unidades\nSL-04 / Silla ergonómica gris / 6\nMS-12 / Mesa de 120 x 60 cm / 3\nLP-01 / Lámpara de escritorio LED / 6\n\nObservaciones: se firma la recepción conforme. Una de las lámparas se entrega con la caja abierta, pero el producto está en buen estado.',
      },
      {
        title: 'Factura simplificada',
        text: 'FACTURA N.º F-2026-0815\nFecha de emisión: 30/04/2026\nEmisor: Suministros Ebro, S.L., NIF B26123456\nCliente: Academia Najerilla, NIF B26654321\n\nConcepto: 15 licencias anuales del programa de gestión.\nBase imponible: 1.350,00 €\nIVA (21 %): 283,50 €\nTotal factura: 1.633,50 €\n\nVencimiento: 30/05/2026. Pago por transferencia a la cuenta que figura en el contrato. Para cualquier duda sobre esta factura, escriba a facturacion@ejemplo.es indicando su número.',
      },
    ],
  },
  {
    number: 18,
    title: 'Noticias',
    description: 'Textos periodísticos sobre economía y empresa, con párrafos largos.',
    newKeys: '',
    exercises: [
      {
        title: 'El comercio local',
        text: 'Las ventas del comercio local crecieron un 4,2 % durante el último trimestre, según los datos publicados ayer por la Cámara de Comercio. El aumento se concentró en la alimentación y en el pequeño comercio de barrio, que ha recuperado clientes gracias a las campañas de compra de proximidad y a la venta por internet con recogida en tienda.\n\nLos comerciantes consultados valoran positivamente la evolución, aunque advierten de que el incremento de los costes de la energía sigue reduciendo sus márgenes.',
      },
      {
        title: 'Empleo en la comunidad',
        text: 'El paro registrado bajó en 1.240 personas el pasado mes, lo que sitúa la tasa de desempleo en su nivel más bajo de los últimos quince años. El sector servicios fue el que más contratos firmó, seguido de la industria agroalimentaria, muy ligada a la campaña de la vendimia.\n\nLos responsables de empleo destacaron el papel de la Formación Profesional, cuyos titulados encuentran trabajo con más rapidez que la media. Los perfiles administrativos con conocimientos de programas de gestión y de idiomas son de los más solicitados por las empresas de la zona.',
      },
      {
        title: 'La digitalización de las pymes',
        text: 'Más de la mitad de las pequeñas y medianas empresas de la región ya utiliza la factura electrónica, según un estudio presentado esta semana. El informe señala que la obligación legal de emitir facturas en formato digital, que entrará en vigor de forma progresiva, ha acelerado un cambio que muchas empresas tenían pendiente.\n\nSin embargo, el estudio también advierte de que una de cada cuatro pymes no dispone de personal formado para gestionar estos sistemas. Las asociaciones empresariales piden más cursos de formación y ayudas para la compra de programas informáticos, especialmente para los negocios con menos de diez trabajadores.',
      },
    ],
  },
  {
    number: 19,
    title: 'Textos técnicos de administración',
    description: 'Definiciones y procedimientos del trabajo administrativo, con vocabulario específico.',
    newKeys: '',
    exercises: [
      {
        title: 'El registro de entrada',
        text: 'El registro de entrada es el libro, en papel o en formato electrónico, en el que se anotan todos los documentos que llegan a una organización. Cada anotación debe incluir, como mínimo, un número de orden correlativo, la fecha y la hora de recepción, quién lo envía, a quién va dirigido dentro de la organización y un breve resumen del contenido.\n\nGracias al registro, es posible demostrar en qué momento se recibió un documento, algo fundamental cuando hay plazos legales, y localizarlo con rapidez cuando alguien lo necesita. Por eso conviene registrar cada documento el mismo día en que llega, sin acumular retrasos.',
      },
      {
        title: 'El archivo de documentos',
        text: 'Archivar no consiste solo en guardar papeles: es organizarlos para poder encontrarlos después. Los sistemas de clasificación más habituales son el alfabético, el numérico, el cronológico, el geográfico y el temático, y muchas empresas combinan varios de ellos.\n\nEl ciclo de vida de un documento pasa por tres fases. En el archivo de gestión se conservan los documentos que se consultan con frecuencia; en el archivo intermedio, los que se consultan poco pero aún deben guardarse; y en el archivo histórico, los que tienen valor permanente. Cada organización debe establecer cuánto tiempo se guarda cada tipo de documento y cuándo puede destruirse de forma segura.',
      },
      {
        title: 'La nómina',
        text: 'La nómina es el documento que justifica el pago del salario a un trabajador. En su cabecera figuran los datos de la empresa y del trabajador, el periodo de liquidación y la categoría profesional.\n\nEl cuerpo de la nómina se divide en devengos y deducciones. Los devengos son todas las cantidades que recibe el trabajador: el salario base, los complementos, las horas extraordinarias y las pagas extraordinarias. Las deducciones son las cantidades que se descuentan, como las cotizaciones a la Seguridad Social y la retención del Impuesto sobre la Renta de las Personas Físicas.\n\nLa diferencia entre el total devengado y el total de deducciones es el líquido a percibir, es decir, la cantidad que el trabajador cobra realmente.',
      },
    ],
  },
  {
    number: 20,
    title: 'Textos técnicos largos',
    description: 'Los textos más largos y exigentes del programa. Respira, mantén el ritmo y cuida la precisión.',
    newKeys: '',
    exercises: [
      {
        title: 'El proceso de compra',
        text: 'El proceso de compra de una empresa comienza cuando un departamento detecta una necesidad y la comunica mediante una solicitud interna. El departamento de compras busca proveedores, pide presupuestos y compara las ofertas teniendo en cuenta no solo el precio, sino también la calidad, el plazo de entrega, las condiciones de pago y el servicio posventa.\n\nUna vez elegida la empresa proveedora, se emite la hoja de pedido, que debe indicar con claridad la referencia de cada producto, las unidades, el precio unitario, la forma de pago y el lugar de entrega. Cuando llega la mercancía, el almacén la revisa, comprueba que coincide con el albarán y firma la recepción.\n\nPor último, la empresa proveedora envía la factura. Antes de pagarla, el departamento de administración comprueba que los datos coinciden con el pedido y con el albarán, que los cálculos son correctos y que el IVA está bien aplicado. Solo entonces se contabiliza y se programa el pago en la fecha de vencimiento acordada.',
      },
      {
        title: 'La atención al cliente',
        text: 'La atención al cliente es una de las tareas más visibles del personal administrativo, porque de ella depende en gran medida la imagen que la empresa transmite. Tanto en la atención presencial como en la telefónica o por correo electrónico, conviene seguir unas pautas comunes: saludar con cortesía, identificarse, escuchar sin interrumpir, hacer preguntas para entender bien la consulta y resumir al final lo que se ha acordado.\n\nCuando alguien presenta una queja, es importante no tomársela como algo personal. Hay que agradecerle que nos avise, mostrar interés por resolver el problema y, si no es posible darle una solución inmediata, comprometerse a un plazo concreto y cumplirlo. Todas las reclamaciones deben registrarse, porque permiten detectar errores que se repiten y mejorar el servicio.\n\nPor último, la protección de datos obliga a tratar con cuidado la información personal de la clientela: solo se pide la que es necesaria, se guarda de forma segura y no se comunica a terceros sin su consentimiento.',
      },
      {
        title: 'La organización de una reunión',
        text: 'Organizar una reunión de trabajo exige planificación. En primer lugar, se fija el objetivo de la reunión y se decide quiénes deben asistir; invitar a demasiadas personas suele hacerla más larga y menos útil. Después se elige la fecha, la hora y el lugar, se reserva la sala y se comprueba que el material necesario, como el proyector o la conexión para las videollamadas, funciona correctamente.\n\nCon varios días de antelación se envía la convocatoria, que debe incluir el orden del día, es decir, la lista de asuntos que se van a tratar, junto con los documentos que los participantes deben leer antes. Durante la reunión, una persona modera el turno de palabra y controla el tiempo, y otra toma nota de los acuerdos.\n\nAl terminar, se redacta el acta, en la que constan la fecha, los asistentes, los temas tratados y los acuerdos adoptados, con el nombre de los responsables de cada tarea y su plazo. El acta se envía a todas las personas asistentes para que puedan revisarla y se archiva junto con la documentación de la reunión.',
      },
    ],
  },
];

/** Las 20 lecciones, con 8 ejercicios cada una: los de siempre y, detrás, los añadidos para afianzar. */
export const LESSONS: Lesson[] = BASE.map((l) => ({ ...l, exercises: [...l.exercises, ...(MORE_EXERCISES[l.number] ?? [])] }));

/** Caracteres que se pueden usar en la lección n: el espacio y las teclas de las lecciones 1..n. */
export function allowedChars(n: number): Set<string> {
  if (n >= 10) return TYPEABLE;
  const set = new Set<string>([' ']);
  for (const l of LESSONS.slice(0, n)) for (const c of l.newKeys) set.add(c);
  return set;
}

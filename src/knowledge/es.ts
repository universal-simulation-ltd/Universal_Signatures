import type { Article } from './types'

const articles: Article[] = [
  {
    id: 'electronic-digital-wet-signatures',
    title: 'Firmas electrónicas, digitales y manuscritas',
    summary: 'Tres cosas a las que se llama «firma», y cuál crea esta aplicación.',
    group: 'Lo básico',
    body: `La palabra «firma» se usa para cosas bastante distintas. Conviene saber diferenciarlas.

## La firma manuscrita

Es la firma de siempre: escribes tu nombre con tinta sobre papel. En inglés se la llama firma «húmeda», porque la tinta aún está fresca en la página.

## La firma electrónica

Una firma electrónica es cualquier forma electrónica de mostrar que aceptas un documento. Puede ser tan sencilla como una imagen de tu firma manuscrita colocada en un PDF, un nombre escrito con el teclado o una casilla marcada en un sitio web. Muchos países reconocen la firma electrónica para una amplia variedad de acuerdos cotidianos, aunque algunos documentos, como ciertos trámites inmobiliarios, familiares o judiciales, pueden tener normas adicionales.

## La firma digital

Una firma digital es un tipo técnico concreto de firma electrónica. Utiliza criptografía y un certificado, normalmente emitido por una entidad de confianza, para sellar el documento. Si alguien modifica el archivo después, un programa como un lector de PDF puede detectarlo e indicar que la firma ya no es válida.

## Qué crea Universal Signatures

Universal Signatures crea **firmas electrónicas**. Coloca una imagen de tu firma dibujada o escrita en una página de un PDF. No añade al archivo una firma digital basada en certificados.

Si decides añadir un certificado de firma (consulta «Certificados de firma y registros verificables»), también obtienes un registro independiente de la huella del documento, que ayuda a demostrar más adelante que un archivo es el que tú firmaste. Es una prueba útil, pero no equivale a una firma digital basada en certificados.

## Una nota sobre la ley

Que una firma electrónica sea aceptable depende de dónde te encuentres, del tipo de documento y de lo que acepten las demás partes. Esta es información general, no asesoramiento jurídico. Si un documento es importante, comprueba qué acepta el destinatario o consulta a un profesional cualificado.`,
  },
  {
    id: 'signature-image-formats',
    title: 'Por qué tu firma es un PNG transparente',
    summary: 'Los formatos de imagen explicados, y por qué la transparencia importa en una firma.',
    group: 'Lo básico',
    body: `Toda firma que crees en esta aplicación, ya sea dibujada, escrita o dibujada en tu teléfono, se convierte en una imagen PNG con fondo transparente. Te explicamos por qué.

## Píxeles y formatos

Una imagen digital es una cuadrícula de diminutos cuadrados de color llamados píxeles. Un formato de imagen es simplemente una forma acordada de guardar esa cuadrícula en un archivo. Los más habituales son:

- **JPEG** está pensado para fotografías. Reduce el tamaño de los archivos descartando detalles que el ojo apenas percibe. No admite transparencia, así que cada píxel tiene un color sólido, normalmente blanco alrededor de una firma.
- **PNG** conserva cada píxel exactamente como era (es un formato «sin pérdida») y admite transparencia, de modo que los píxeles pueden ser total o parcialmente transparentes.
- **WebP** es un formato más reciente que puede usar ambos tipos de compresión y también admite transparencia, aunque los programas más antiguos no siempre lo reconocen.

## Por qué importa la transparencia

Los documentos rara vez son de un blanco puro. Puede haber una línea para firmar, un recuadro sombreado, un campo de formulario o texto impreso justo donde quieres firmar. Una firma en JPEG quedaría encima como un rectángulo blanco que taparía lo que hay debajo. Un PNG transparente deja solo la tinta, y la página se ve alrededor de los trazos, igual que con un bolígrafo.

## Por qué importa que no haya pérdida

Las firmas son líneas finas con bordes nítidos. La compresión del JPEG suele desdibujar esos bordes y dejar pequeñas manchas alrededor. El PNG mantiene las líneas nítidas.

## Las firmas escritas también se convierten en imágenes

Cuando escribes tu nombre, la aplicación lo dibuja con la fuente cursiva elegida y guarda el resultado como PNG. Así, una firma escrita se ve igual en cualquier ordenador que abra el PDF, aunque no tenga esa fuente instalada.`,
  },
  {
    id: 'how-signing-works',
    title: 'Qué ocurre cuando firmas un PDF',
    summary: 'Todo ocurre en tu navegador y el documento nunca se sube.',
    group: 'Cómo funciona',
    body: `Firmar un PDF con Universal Signatures ocurre por completo dentro de tu navegador web, en tu propio dispositivo.

## Los pasos

1. Creas una firma dibujándola con el ratón, el dedo o un lápiz óptico, escribiendo tu nombre con una fuente cursiva o dibujándola en tu teléfono.
2. Eliges un PDF. Tu navegador lee el archivo y muestra sus páginas, sin enviarlo a ningún sitio.
3. Eliges la página, la posición y el tamaño. Puedes colocar la firma en una esquina, en un borde o en el centro, o elegir un punto exacto en una vista previa de la página.
4. Si añadiste un nombre, una fecha o una hora, puedes estamparlos debajo de la firma.
5. La aplicación coloca la imagen de la firma en la página y te ofrece un archivo nuevo para guardar, con «-signed» añadido al nombre original.

Tu archivo original no se modifica. La copia firmada es un archivo nuevo.

## Funciona sin conexión

Como firmar no necesita ningún servidor, puedes firmar un PDF con la conexión a internet desactivada. Solo las funciones opcionales necesitan conexión: firmar en el teléfono, añadir un certificado de firma y enviar un documento para que lo firmen.

## Qué hace y qué no hace

- Coloca una imagen de tu firma en una página del documento. No rellena campos de formulario ni une varios documentos.
- No bloquea el PDF. Cualquier persona con el programa adecuado podría seguir editando la copia firmada. Un certificado de firma guarda una huella del original sin firmar. Sirve para demostrar más adelante qué documento firmaste, pero no detecta cambios hechos en la copia firmada.
- Las firmas escritas usan una de las fuentes cursivas incluidas o un archivo de fuente que importes tú. Una fuente importada solo se usa en tu dispositivo durante esa sesión.

## Consejos

- Firma con un trazo firme. Siempre puedes pulsar «Borrar» y volver a intentarlo.
- Usa el control de tamaño en lugar de ampliar la página, para que la firma guarde proporción con el documento.
- Conserva el original sin firmar si piensas añadir un certificado de firma, porque la huella del certificado describe ese original.`,
  },
  {
    id: 'sign-on-your-phone',
    title: 'Firmar en tu teléfono',
    summary: 'Cómo el código QR y el PIN llevan una firma del teléfono al ordenador.',
    group: 'Cómo funciona',
    body: `Dibujar una firma con el ratón resulta incómodo. Firmar en tu teléfono te permite usar el dedo sobre una pantalla táctil, mientras el documento permanece en tu ordenador.

## Cómo funciona

1. En tu ordenador, elige la opción del teléfono. La aplicación muestra un código QR y un PIN de 6 cifras.
2. Escanea el código QR con la cámara de tu teléfono. Se abre una página de firma en el navegador del teléfono.
3. Introduce el PIN en el teléfono y dibuja tu firma.
4. La firma aparece en tu ordenador, lista para usar.

## Cómo viaja la firma

Tu teléfono y tu ordenador no pueden comunicarse directamente, así que la imagen de la firma viaja por internet a través de un relé en directo. El relé reenvía el mensaje en cuanto llega. No se guarda en ninguna base de datos, y funciona igual tanto si has iniciado sesión como si no.

Solo la imagen de la firma hace este recorrido. El PDF permanece en tu ordenador en todo momento.

## Qué lo mantiene privado

- El código QR contiene un código aleatorio de un solo uso, difícil de adivinar, de modo que solo alguien que vea tu pantalla puede abrir la página correcta.
- Tu ordenador solo acepta una firma que lleve el PIN mostrado en su propia pantalla. Cualquier otra cosa se ignora.
- Si quieres empezar de nuevo, puedes pedir un código QR y un PIN nuevos.

Trata el código QR y el PIN como cualquier código temporal: no compartas una foto de tu pantalla mientras se muestran.`,
  },
  {
    id: 'signing-certificates',
    title: 'Certificados de firma y registros verificables',
    summary: 'Qué registran la página de certificado y el código QR opcionales, y qué demuestran.',
    group: 'Cómo funciona',
    body: `Si has iniciado sesión con un Universal ID, puedes marcar **Añadir un certificado de firma** antes de firmar. Es opcional y gratuito.

## Qué obtienes

- Una **página de certificado** añadida al final del PDF firmado.
- Un pequeño **código QR** junto a tu firma, con el texto «Escanear para verificar».
- Un **registro** en nuestros servidores que cualquiera con el enlace puede consultar.

## Qué contiene el registro

- La dirección de correo electrónico de tu Universal ID.
- El nombre del archivo original.
- Una huella SHA-256 (un «hash») del documento tal como era antes de firmarlo.
- La hora en que se creó el registro, según el reloj de nuestro servidor.

El documento en sí nunca se sube. Un hash es una cadena corta de letras y números calculada a partir del contenido del archivo. El mismo archivo siempre da el mismo hash, un archivo que difiera en un solo carácter da uno completamente distinto, y no es posible reconstruir el archivo a partir de su hash.

## La página de certificado

La página separa los datos registrados por nuestro servidor (tu correo verificado, la hora y el identificador del certificado) de los que informó tu propio dispositivo (su reloj y su zona horaria). La página indica que este segundo grupo es autodeclarado, porque el reloj de un ordenador puede ajustarse a cualquier valor. No se registra ninguna ubicación.

## Comprobar un documento

Al escanear el código QR, o al abrir el enlace impreso en la página de certificado, se muestra el registro: quién firmó, el nombre del archivo, cuándo se registró y la huella. Para confirmar que una copia es la que se firmó, calcula el hash SHA-256 del original sin firmar y compáralo con el que aparece. Si coinciden, el registro se refiere a ese archivo exacto.

## Qué no demuestra

El registro muestra que un Universal ID concreto registró la huella de ese documento en ese momento. No confirma la identidad del firmante más allá de su dirección de correo, y no registra nada sobre dónde se encontraba.

## Piensa en el nombre del archivo

El nombre del archivo es información real. Un nombre como «Carta de dimisión.pdf» dice algo aunque el contenido nunca salga de tu dispositivo. Si eso te importa, cambia antes el nombre del archivo o deja la casilla sin marcar. La firma funciona exactamente igual sin ella.`,
  },
  {
    id: 'privacy-and-storage',
    title: 'Dónde se guarda tu firma',
    summary: 'Guardar en este dispositivo, guardar en un archivo y qué sale de tu dispositivo.',
    group: 'Privacidad y seguridad',
    body: `Puedes usar Universal Signatures sin cuenta y sin que nada de lo que firmes salga de tu dispositivo. Esto es exactamente lo que se guarda, y dónde.

## Guardadas en este dispositivo

Puedes conservar hasta seis firmas en este navegador para reutilizarlas más adelante. Se guardan en el almacenamiento propio de tu navegador en este dispositivo, y no hace falta ninguna cuenta. Una firma guardada con la sesión iniciada solo se ve mientras esa cuenta tiene la sesión iniciada. Una guardada sin iniciar sesión la ven todas las personas que usan este navegador. Si borras los datos del navegador para este sitio, se eliminan, y no te acompañan a otros dispositivos ni navegadores.

## Guardadas en un archivo

Para usar tus firmas guardadas en otro navegador o en otro dispositivo, elige **Guardar en un archivo**. Obtendrás un pequeño archivo .json con la imagen de cada firma guardada, su nombre y su etiqueta, si se dibujó o se escribió, y la fecha. Ábrelo con **Abrir un archivo** en el otro dispositivo y las firmas se añadirán a las que ya estén guardadas allí. No se sube nada: el archivo va donde tú lo pongas.

- Puedes ponerle una contraseña al archivo. Entonces se cifra (AES-256) y solo se abre con esa contraseña. Una contraseña olvidada no se puede recuperar.
- Sin contraseña, cualquiera que obtenga el archivo puede ver tus firmas, así que guárdalo en un lugar privado.
- Abrir un archivo nunca sustituye lo que ya está guardado. Una firma que ya está ahí no se añade dos veces.

No existe ninguna copia en línea de tus firmas guardadas. Si has iniciado sesión con un Universal ID y tienes en él una firma principal (guardada en la página «Me» del UNI·SIM Hub), la aplicación la muestra para que puedas firmar con ella.

## Qué sale de tu dispositivo, y cuándo

- **Nunca:** un PDF que firmas tú, en ninguna de las funciones de esta aplicación.
- **Cuando firmas en el teléfono:** la imagen de la firma que dibujaste, que pasa por un relé en directo y no se guarda.
- **Cuando añades un certificado de firma:** tu dirección de correo, el nombre del archivo y la huella del documento. El registro se conserva mientras exista tu Universal ID.
- **Cuando envías un PDF para que otra persona lo firme:** el PDF, tu dirección de correo y la de esa persona. Cuando esa persona lo abre y lo firma, el servidor registra además las horas, su dirección IP, el país correspondiente y su navegador (la página pública del certificado solo muestra el país). Una solicitud completada (el PDF, la copia firmada, estos datos y su página de certificado) se conserva 7 años después de la firma y luego se elimina; descarga una copia para conservarla más tiempo. Retirar una solicitud que no se ha firmado la elimina de inmediato. Un propietario o administrador de la empresa (en una solicitud sin empresa, quien la envió) puede eliminar antes una solicitud completada; sus copias firmadas se eliminan entonces durante la noche.
- **Cuando has iniciado sesión:** un aviso de que se abrió la aplicación, para que la página de actividad de tu cuenta sea exacta. No dice nada de tus documentos.
- **Una vez al día, la primera vez que abres la aplicación:** tras tu primer clic o pulsación de tecla, se suma uno al recuento anónimo de aperturas diarias. Solo contiene el nombre de la aplicación y el tipo de plataforma (web): ningún identificador, ninguna cuenta y nada sobre tus documentos. Una marca de «ya contado hoy» se queda en este dispositivo y nunca se envía.

La aplicación no contiene scripts de publicidad ni de seguimiento de terceros.

## Tu Universal ID

Tu Universal ID es la cuenta única que comparten las aplicaciones de UNI·SIM. Solo la necesitas para dos cosas en las que interviene otra persona: un certificado de firma que otros pueden comprobar y el envío de un documento para que lo firmen. Firmar un PDF, y guardar o trasladar tus firmas, nunca la requiere.`,
  },
]

export default articles

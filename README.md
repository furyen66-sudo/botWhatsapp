# Bot de WhatsApp para Lic. Celia Soler

Proyecto simple en `Node.js` + `Express` para recibir mensajes desde `WhatsApp Business Cloud API` por webhook y responder consultas del consultorio de Lic. Celia Soler, Nutricionista.

Esta version esta pensada para ser mas simple, limpia y facil de deployar en Render.

## Que hace el bot

- Verifica el webhook de Meta en `GET /webhook`
- Recibe mensajes de WhatsApp en `POST /webhook`
- Muestra un mensaje inicial con el enlace de turnos
- Ofrece 2 opciones:
  - consultar cobertura de obra social
  - hablar con Celia
- Permite responder si una obra social tiene cobertura segun una lista configurable

## Alcance y limites

El bot esta orientado al canal de WhatsApp del consultorio y funciona como asistente inicial de contacto.

## Stack

- Node.js
- Express
- JavaScript CommonJS
- Sin TypeScript
- Sin base de datos
- Sin Redis

## Estructura

- `package.json`
- `server.js`
- `.env.example`
- `.gitignore`
- `render.yaml`
- `README.md`

## Instalacion

1. Instalar dependencias:

```bash
npm install
```

2. Crear tu archivo `.env` a partir de `.env.example`.

## Variables de entorno

Archivo `.env.example`:

```env
PORT=3000
VERIFY_TOKEN=mi_token_de_verificacion_123
WHATSAPP_TOKEN=token_de_meta
PHONE_NUMBER_ID=phone_number_id_de_meta
GRAPH_API_VERSION=v20.0
COVERED_OBRAS_SOCIALES=osde,swiss medical,galeno
```

Descripcion:

- `PORT`: puerto del servidor
- `VERIFY_TOKEN`: token que Meta usara para verificar el webhook
- `WHATSAPP_TOKEN`: token de acceso de WhatsApp Cloud API
- `PHONE_NUMBER_ID`: identificador del numero configurado en Meta
- `GRAPH_API_VERSION`: version de Graph API a utilizar
- `COVERED_OBRAS_SOCIALES`: lista separada por comas con las obras sociales que si tienen cobertura

## Ejecutar localmente

```bash
npm install
npm start
```

El servidor quedara disponible en:

```text
http://localhost:3000
```

Endpoints:

- `GET /`
- `GET /webhook`
- `POST /webhook`

## Configuracion en Meta

En la configuracion del webhook de WhatsApp Cloud API, usa:

- URL del webhook:

```text
https://TU-SERVICIO.onrender.com/webhook
```

- Token de verificacion:

```text
El mismo valor configurado en VERIFY_TOKEN
```

Despues de verificar el webhook, asegurate de suscribirte al campo `messages`.

## Deploy en Render

1. Crear un nuevo `Web Service` en Render.
2. Conectar este repositorio.
3. Render puede detectar automaticamente la configuracion desde `render.yaml`.
4. Agregar las variables de entorno del archivo `.env.example` con tus valores reales.
5. Render ejecutara el proyecto con:

```bash
npm start
```

El servidor escucha en `process.env.PORT || 3000`, por lo que es compatible con Render.

Si preferis no usar `render.yaml`, tambien podes crear el servicio manualmente con runtime `Node` y comando de inicio `npm start`.

## Notas de implementacion

- El bot usa `fetch` nativo de Node.js para enviar mensajes a la Cloud API.
- No guarda datos personales en archivos ni en base de datos.
- Mantiene solo un estado temporal en memoria por numero para saber si espera una obra social o un mensaje para Celia.
- Si llega un webhook sin `messages`, responde `200` para evitar reintentos innecesarios.
- La logica de respuestas vive en la funcion `getBotResponse(text)`.

require('dotenv').config();

const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const REQUIRED_ENV_VARS = [
  'VERIFY_TOKEN',
  'WHATSAPP_TOKEN',
  'PHONE_NUMBER_ID',
  'GRAPH_API_VERSION'
];

function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error(
      `Faltan variables de entorno requeridas: ${missing.join(', ')}`
    );
    process.exit(1);
  }
}

function normalizeText(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function includesAny(text, keywords) {
  return keywords.some((keyword) => text.includes(keyword));
}

function withDisclaimer(message) {
  return `${message}\n\nLa informacion brindada por este chat es orientativa y no reemplaza una consulta nutricional personalizada.`;
}

function getBotResponse(text) {
  const normalizedText = normalizeText(text);

  if (!normalizedText) {
    return 'Gracias por escribir al consultorio de nutricion. Recibimos tu consulta. Podes escribir "turno", "horarios", "ubicacion", "online", "precios" o "primera consulta" para recibir informacion.';
  }

  if (
    includesAny(normalizedText, [
      'hola',
      'buenas',
      'buen dia',
      'buenos dias',
      'buenas tardes',
      'buenas noches'
    ])
  ) {
    return [
      'Hola, gracias por comunicarte con el consultorio de nutricion.',
      'Estas son algunas opciones disponibles:',
      '1. Solicitar turno',
      '2. Consultar horarios',
      '3. Consultar ubicacion',
      '4. Consultar atencion online',
      '5. Consultar precios',
      '6. Primera consulta',
      '7. Reprogramar turno'
    ].join('\n');
  }

  if (includesAny(normalizedText, ['cancelar', 'reprogramar', 'cambiar turno'])) {
    return 'Podes solicitar la reprogramacion o cancelacion de tu turno indicando tu nombre completo, el dia del turno y el nuevo horario preferido.';
  }

  if (includesAny(normalizedText, ['primera consulta'])) {
    return [
      'La primera consulta nutricional suele incluir:',
      '- Entrevista inicial',
      '- Evaluacion de habitos',
      '- Definicion de objetivos',
      '- Revision de antecedentes relevantes',
      '- Organizacion de un plan alimentario personalizado'
    ].join('\n');
  }

  if (includesAny(normalizedText, ['turno', 'cita', 'consulta', 'agendar', 'reservar'])) {
    return [
      'Podes solicitar un turno enviando estos datos:',
      '- Nombre completo',
      '- Motivo de consulta',
      '- Si preferis atencion online o presencial',
      '- Tu disponibilidad horaria'
    ].join('\n');
  }

  if (includesAny(normalizedText, ['horario', 'horarios'])) {
    return [
      'Los horarios de atencion son:',
      'Lunes a viernes de 9:00 a 18:00',
      'Sabados de 9:00 a 13:00',
      'Si queres, tambien podemos ayudarte a coordinar un turno segun tu disponibilidad.'
    ].join('\n');
  }

  if (includesAny(normalizedText, ['ubicacion', 'direccion'])) {
    return [
      'El consultorio atiende en una ubicacion centrica de facil acceso.',
      'Direccion de referencia: Av. Principal 123, piso 2, oficina B.',
      'Si queres, podes pedirnos tambien el link de Google Maps.'
    ].join('\n');
  }

  if (includesAny(normalizedText, ['online', 'virtual', 'videollamada'])) {
    return 'Realizamos consultas online por videollamada. Luego de la consulta, el plan o seguimiento puede enviarse de forma digital.';
  }

  if (includesAny(normalizedText, ['presencial'])) {
    return 'Tambien realizamos consultas presenciales en el consultorio. Si queres, te compartimos horarios y disponibilidad.';
  }

  if (includesAny(normalizedText, ['precio', 'precios', 'valor', 'costo', 'arancel'])) {
    return 'Los valores pueden variar segun el tipo de consulta y seguimiento. Si queres, te compartimos la informacion actualizada para primera consulta y controles.';
  }

  if (includesAny(normalizedText, ['control', 'seguimiento', 'revision'])) {
    return 'Los controles de seguimiento sirven para revisar avances, ajustar el plan y resolver dudas segun la evolucion de cada paciente.';
  }

  if (includesAny(normalizedText, ['plan alimentario', 'plan', 'dieta', 'menu'])) {
    return withDisclaimer(
      'Los planes alimentarios se realizan de forma personalizada, segun objetivos, habitos, estado de salud y preferencias de cada persona.'
    );
  }

  if (includesAny(normalizedText, ['bajar de peso', 'descenso de peso', 'adelgazar'])) {
    return withDisclaimer(
      'El consultorio puede acompanarte en procesos de descenso de peso con un enfoque personalizado, sostenible y saludable.'
    );
  }

  if (
    includesAny(normalizedText, [
      'aumentar masa',
      'masa muscular',
      'volumen',
      'musculo'
    ])
  ) {
    return withDisclaimer(
      'Tambien se puede trabajar en estrategias de alimentacion para aumento de masa muscular, considerando actividad fisica, horarios y objetivos.'
    );
  }

  if (includesAny(normalizedText, ['deportiva', 'deporte', 'entrenamiento', 'gym'])) {
    return withDisclaimer(
      'Se realizan consultas orientadas a nutricion deportiva y rendimiento, adaptadas al tipo de entrenamiento y objetivos personales.'
    );
  }

  if (
    includesAny(normalizedText, [
      'diabetes',
      'hipertension',
      'colesterol',
      'celiaquia',
      'embarazo',
      'resistencia a la insulina',
      'tiroides'
    ])
  ) {
    return 'Podemos orientarte en la consulta, pero para recomendaciones especificas es importante evaluar tu caso, antecedentes y estudios. Este chat no reemplaza una consulta profesional.';
  }

  if (includesAny(normalizedText, ['pago', 'transferencia', 'efectivo', 'mercado pago'])) {
    return 'Los medios de pago disponibles son transferencia bancaria, efectivo y Mercado Pago. Si queres, te indicamos las opciones vigentes al confirmar el turno.';
  }

  if (
    includesAny(normalizedText, [
      'que debo llevar',
      'que tengo que llevar',
      'llevar',
      'estudios',
      'medicacion'
    ])
  ) {
    return 'Para la consulta podes llevar estudios recientes si tenes, medicacion actual si corresponde y cualquier informacion medica relevante.';
  }

  return 'Gracias por escribir al consultorio de nutricion. Recibimos tu consulta. Podes escribir "turno", "horarios", "ubicacion", "online", "precios" o "primera consulta" para recibir informacion.';
}

async function sendWhatsAppMessage(to, body) {
  const url = `https://graph.facebook.com/${process.env.GRAPH_API_VERSION}/${process.env.PHONE_NUMBER_ID}/messages`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        text: { body }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `Error al enviar mensaje de WhatsApp. Status: ${response.status}. Detalle: ${errorText}`
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error al conectar con WhatsApp Cloud API:', error.message);
    return false;
  }
}

app.get('/', (req, res) => {
  res.status(200).send('Bienvenido al bot consultor de nutricion');
});

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
    console.log('Webhook verificado correctamente.');
    return res.status(200).send(challenge);
  }

  console.warn('Intento de verificacion de webhook rechazado.');
  return res.sendStatus(403);
});

app.post('/webhook', async (req, res) => {
  const message = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

  if (!message) {
    console.log('Webhook recibido sin mensajes procesables.');
    return res.sendStatus(200);
  }

  const from = message.from;
  const incomingText = message.text?.body || '';

  if (!from || !incomingText) {
    console.log('Mensaje recibido sin texto o sin remitente procesable.');
    return res.sendStatus(200);
  }

  console.log('Mensaje entrante recibido para procesamiento.');

  const botResponse = getBotResponse(incomingText);
  await sendWhatsAppMessage(from, botResponse);

  return res.sendStatus(200);
});

validateEnv();

app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});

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

const APPOINTMENT_LINK = 'https://licsoler.site.agendapro.com/ar';
const COVERED_INSURANCES = (process.env.COVERED_OBRAS_SOCIALES || '')
  .split(',')
  .map((item) => normalizeText(item))
  .filter(Boolean);
const userStates = new Map();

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

function getMainMenuMessage() {
  return [
    'Hola!',
    '',
    'Gracias por comunicarte con Lic. Celia Soler, Nutricionista.',
    '',
    'Atencion presencial en Clinica El Castano - Consultorios externos (San Luis y Estados Unidos, San Juan).',
    '',
    'Si queres reservar un turno, podes hacerlo directamente desde el siguiente enlace:',
    '',
    APPOINTMENT_LINK,
    '',
    'Si necesitas ayuda, elegi una opcion:',
    '',
    '1. Consultar cobertura de obra social',
    '2. Hablar con Celia',
    '',
    'Te responderemos a la brevedad.'
  ].join('\n');
}

function getInsurancePromptMessage() {
  return [
    'Perfecto',
    '',
    'Por favor, escribi el nombre de tu obra social y te confirmare si tiene cobertura.',
    '',
    'Si trabajamos con ella, tambien te informare la documentacion necesaria para gestionar la autorizacion.'
  ].join('\n');
}

function getTalkToCeliaMessage() {
  return [
    'Perfecto!',
    '',
    'Dejame tu consulta o contame brevemente cual es tu objetivo, y Celia te respondera a la brevedad.',
    '',
    'Quedo atenta.'
  ].join('\n');
}

function getCoveredInsuranceMessage() {
  return [
    'Trabajamos con esa obra social.',
    '',
    'Valores:',
    '* Consulta o control: $15.000',
    '* Primera consulta + plan alimentario: $30.000',
    '',
    'Para la atencion necesitaremos:',
    'DNI',
    'Numero de afiliado/a',
    'Token (si corresponde)',
    '',
    'Podes reservar tu turno aqui:',
    '',
    APPOINTMENT_LINK
  ].join('\n');
}

function getUncoveredInsuranceMessage() {
  return [
    'Actualmente no trabajo con esa obra social.',
    '',
    'De todas formas, podes atenderte de manera particular:',
    '',
    '* Consulta o control: $30.000',
    '* Primera consulta + plan alimentario: $60.000',
    '',
    'Reserva tu turno aqui:',
    '',
    APPOINTMENT_LINK
  ].join('\n');
}

function getCeliaFollowUpMessage() {
  return 'Gracias por tu mensaje. Celia te respondera a la brevedad.';
}

function isGreeting(text) {
  return includesAny(text, [
    'hola',
    'buenas',
    'buen dia',
    'buenos dias',
    'buenas tardes',
    'buenas noches'
  ]);
}

function isInsuranceMessage(text) {
  return includesAny(text, ['obra social', 'cobertura', 'cubre', 'autorizacion']);
}

function hasInsuranceCoverage(text) {
  if (COVERED_INSURANCES.length === 0) {
    return false;
  }

  return COVERED_INSURANCES.some(
    (insurance) => text.includes(insurance) || insurance.includes(text)
  );
}

function getBotResponse(text, from) {
  const normalizedText = normalizeText(text);
  const currentState = userStates.get(from);

  if (!normalizedText) {
    return getMainMenuMessage();
  }

  if (currentState === 'awaiting_insurance_name') {
    userStates.delete(from);
    return hasInsuranceCoverage(normalizedText)
      ? getCoveredInsuranceMessage()
      : getUncoveredInsuranceMessage();
  }

  if (currentState === 'awaiting_celia_message') {
    userStates.set(from, 'awaiting_celia_message');
    return getCeliaFollowUpMessage();
  }

  if (normalizedText === '1' || isInsuranceMessage(normalizedText)) {
    userStates.set(from, 'awaiting_insurance_name');
    return getInsurancePromptMessage();
  }

  if (
    normalizedText === '2' ||
    includesAny(normalizedText, ['hablar con celia', 'hablar con la nutricionista', 'hablar con celia soler'])
  ) {
    userStates.set(from, 'awaiting_celia_message');
    return getTalkToCeliaMessage();
  }

  if (
    isGreeting(normalizedText) ||
    includesAny(normalizedText, ['turno', 'reservar', 'agendar', 'consulta'])
  ) {
    return getMainMenuMessage();
  }

  if (includesAny(normalizedText, ['clinica', 'castano', 'san luis', 'estados unidos', 'san juan'])) {
    return getMainMenuMessage();
  }

  return getMainMenuMessage();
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

  const botResponse = getBotResponse(incomingText, from);
  await sendWhatsAppMessage(from, botResponse);

  return res.sendStatus(200);
});

validateEnv();

app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});

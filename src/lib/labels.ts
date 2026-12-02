import type { Answer, MomentChannel, SignalKind } from '../types.ts';

/** Texto de cada respuesta posible a un momento. */
export const ANSWER_LABELS: Record<Answer, string> = {
  continue: 'Seguir',
  suspicious: 'Esto es sospechoso',
  unsure: 'No estoy seguro',
};

/** Nombre simple de cada tipo de señal. */
export const SIGNAL_LABELS: Record<SignalKind, string> = {
  urgency: 'Apuro',
  too_good: 'Demasiado bueno',
  fake_domain: 'Otra dirección',
  off_site_payment: 'Pago fuera de la página',
  asks_code: 'Pide clave o código',
  asks_data: 'Pide datos',
  unknown_sender: 'Remitente desconocido',
  impersonation: 'Se hace pasar por otro',
  trust_sign: 'Señal de confianza',
};

/** Cómo se presenta cada canal por donde llega un momento. */
export const CHANNEL_INFO: Record<MomentChannel, { icon: string; arrived: string; open: string }> = {
  popup: { icon: '🏷️', arrived: 'Apareció una ventana con una oferta', open: 'Ver la oferta' },
  email: { icon: '✉️', arrived: 'Le llegó un correo', open: 'Abrir el correo' },
  whatsapp: { icon: '💬', arrived: 'Le llegó un mensaje de WhatsApp', open: 'Abrir el mensaje' },
  chat: { icon: '🗨️', arrived: 'Se abrió un chat', open: 'Abrir el chat' },
  page: { icon: '🌐', arrived: 'Se abrió otra página', open: 'Ver la página' },
};

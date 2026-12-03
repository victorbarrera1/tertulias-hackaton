// La autorización para usar a Javiera. Antes del primer uso, la página dice quién procesa la voz
// (o el mensaje escrito), para qué y cuánto se guarda la conversación. Solo después de que la
// persona acepta se carga el código de la asistente y se pide el micrófono.
//
// En el aparato queda solo que se aceptó y cuándo: ningún dato de la persona. «Borrar los datos de
// este aparato» lo olvida: esa es la forma de retirar la autorización.

const KEY = 'nieto-app:aviso-voz';

export function hasVoiceConsent(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

export function acceptVoiceConsent(now: Date = new Date()) {
  try {
    window.localStorage.setItem(KEY, now.toISOString());
  } catch {
    // Sin almacenamiento, el aviso se muestra de nuevo la próxima vez.
  }
}

export function forgetVoiceConsent() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nada que borrar.
  }
}

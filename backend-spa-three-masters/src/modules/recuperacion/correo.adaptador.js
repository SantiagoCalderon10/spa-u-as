/**
 * Adaptador de correo de recuperación.
 *
 * La lógica de negocio no conoce al proveedor: cambiar de Resend a Brevo (o a
 * SMTP en el futuro) solo requiere tocar esta capa. Sin proveedor configurado
 * se usa un modo `log` para desarrollo; en producción conviene definir
 * `CORREO_PROVEEDOR`, `CORREO_API_KEY` y `CORREO_REMITENTE`.
 */
const PROVEEDORES = Object.freeze({
  resend: {
    url: 'https://api.resend.com/emails',
    construir: ({ apiKey: llave, remitente, correo, asunto, texto, html }) => ({
      headers: {
        Authorization: `Bearer ${llave}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: remitente,
        to: [correo],
        subject: asunto,
        text: texto,
        html,
      }),
    }),
  },
  brevo: {
    url: 'https://api.brevo.com/v3/smtp/email',
    construir: ({ apiKey: llave, remitente, correo, asunto, texto, html }) => ({
      headers: {
        'api-key': llave,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Recuperación', email: remitente },
        to: [{ email: correo }],
        subject: asunto,
        textContent: texto,
        htmlContent: html,
      }),
    }),
  },
});

function escapar(valor) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function crearAdaptadorCorreo(opciones = {}) {
  const proveedor = String(opciones.proveedor || '').trim().toLowerCase();
  const apiKey = String(opciones.apiKey || '').trim();
  const remitente = String(opciones.remitente || '').trim();
  const url = String(opciones.url || '').trim();

  return Object.freeze({
    async enviarRecuperacion({
      correo,
      nombre = '',
      enlace = '',
      expiracionMinutos = 30,
      negocio = 'Three Masters',
    } = {}) {
      const asunto = `Recupera tu contraseña en ${negocio}`;
      const texto = [
        `Hola ${nombre || 'hola'}:`,
        '',
        `Recibimos una solicitud para restablecer la contraseña de tu cuenta en ${negocio}.`,
        '',
        `Abre este enlace para crear una nueva contraseña (vence en ${expiracionMinutos} minutos y solo se puede usar una vez):`,
        enlace,
        '',
        'Si no pediste este cambio, puedes ignorar este correo. Tu contraseña sigue igual.',
      ].join('\n');

      const html = `
        <div style="font-family:Arial,sans-serif;line-height:1.6;color:#333">
          <p>Hola ${escapar(nombre || 'hola')}:</p>
          <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en ${escapar(negocio)}.</p>
          <p>
            <a href="${escapar(enlace)}" style="color:#783e50">Crear una nueva contraseña</a>
          </p>
          <p>El enlace vence en ${expiracionMinutos} minutos y solo se puede usar una vez.</p>
          <p>Si no pediste este cambio, puedes ignorar este correo. Tu contraseña sigue igual.</p>
        </div>
      `;

      if (!proveedor || proveedor === 'log') {
        // Solo para desarrollo: el enlace es un secreto de un solo uso.
        console.info(`[recuperacion] Enlace para ${correo}: ${enlace}`);
        return true;
      }

      const configurado = PROVEEDORES[proveedor];
      if (!configurado || !apiKey || !remitente) {
        console.error(
          `[recuperacion] Correo no enviado: faltan variables de configuración para ${proveedor}.`
        );
        return false;
      }

      try {
        const { headers, body } = configurado.construir({
          apiKey,
          remitente,
          correo,
          asunto,
          texto,
          html,
        });
        const respuesta = await fetch(url || configurado.url, {
          method: 'POST',
          headers,
          body,
          signal: AbortSignal.timeout(10000),
        });

        if (!respuesta.ok) {
          console.error(
            `[recuperacion] El proveedor de correo respondió ${respuesta.status}.`
          );
          return false;
        }

        return true;
      } catch (error) {
        console.error(`[recuperacion] No se pudo enviar el correo: ${error.message}`);
        return false;
      }
    },
  });
}

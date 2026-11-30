/**
 * Códigos temporales (TOTP, RFC 6238) compatibles con Google Authenticator,
 * Microsoft Authenticator, etc. Sin dependencias: solo el módulo crypto de Node.
 * Decisión del Sprint 5: app de códigos temporales, gratuita; SMS descartado por coste.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32(buf) {
  let bits = 0;
  let valor = 0;
  let salida = "";
  for (const byte of buf) {
    valor = (valor << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      salida += ALFABETO[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) salida += ALFABETO[(valor << (5 - bits)) & 31];
  return salida;
}

export function desdeBase32(texto) {
  const limpio = texto.replace(/=+$/, "").toUpperCase().replace(/\s/g, "");
  let bits = 0;
  let valor = 0;
  const bytes = [];
  for (const c of limpio) {
    const i = ALFABETO.indexOf(c);
    if (i < 0) throw new Error("Secreto base32 no válido");
    valor = (valor << 5) | i;
    bits += 5;
    if (bits >= 8) {
      bytes.push((valor >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generarSecreto() {
  return base32(randomBytes(20));
}

export function codigoEn(secreto, instanteMs, paso = 30, digitos = 6) {
  const contador = Math.floor(instanteMs / 1000 / paso);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(contador));
  const hmac = createHmac("sha1", desdeBase32(secreto)).update(buf).digest();
  const desplazamiento = hmac[hmac.length - 1] & 0x0f;
  const binario =
    ((hmac[desplazamiento] & 0x7f) << 24) | (hmac[desplazamiento + 1] << 16) | (hmac[desplazamiento + 2] << 8) | hmac[desplazamiento + 3];
  return String(binario % 10 ** digitos).padStart(digitos, "0");
}

/** Acepta el código actual y el de 30 s antes o después (relojes desajustados). */
export function verificarCodigo(secreto, codigo, instanteMs = Date.now()) {
  if (!/^\d{6}$/.test(codigo)) return false;
  for (const salto of [-1, 0, 1]) {
    const esperado = codigoEn(secreto, instanteMs + salto * 30_000);
    if (timingSafeEqual(Buffer.from(esperado), Buffer.from(codigo))) return true;
  }
  return false;
}

export function uriOtpauth(secreto, cuenta, emisor = "Educa360") {
  const etiqueta = encodeURIComponent(`${emisor}:${cuenta}`);
  return `otpauth://totp/${etiqueta}?secret=${secreto}&issuer=${encodeURIComponent(emisor)}&algorithm=SHA1&digits=6&period=30`;
}

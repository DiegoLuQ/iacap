/**
 * Limpia un RUT dejando únicamente dígitos (0-9) y dígito verificador K,
 * con un máximo de 9 caracteres alfanuméricos (cuerpo de hasta 8 dígitos + 1 DV).
 */
export function cleanRut(value: string): string {
  return value
    .replace(/[^0-9kK]/g, "")
    .toUpperCase()
    .slice(0, 9);
}

/**
 * Formatea un RUT chileno al estándar `11.111.111-1` (o `1.111.111-1`).
 */
export function formatRut(value: string): string {
  const cleaned = cleanRut(value);
  if (cleaned.length <= 1) return cleaned;

  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);

  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${formattedBody}-${dv}`;
}

/**
 * Valida un RUT chileno usando el algoritmo Módulo 11.
 */
export function isValidRut(value: string): boolean {
  const cleaned = cleanRut(value);
  if (cleaned.length < 8 || cleaned.length > 9) return false;

  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);

  if (!/^\d+$/.test(body)) return false;

  let sum = 0;
  let multiplier = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  const expectedDv =
    remainder === 11 ? "0" : remainder === 10 ? "K" : String(remainder);

  return dv === expectedDv;
}

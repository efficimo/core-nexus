/** The bytes of a hexadecimal text (an even number of digits, checked beforehand). */
export function hexToBytes(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g) ?? [], (h) => Number.parseInt(h, 16));
}

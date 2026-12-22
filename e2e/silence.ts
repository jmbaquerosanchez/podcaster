/** Some seconds of silence, as a WAV file of 8,000 samples of one byte per second. */
export function silence(seconds: number) {
  const samples = 8000 * seconds;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // Channels
  header.writeUInt32LE(8000, 24); // Samples per second
  header.writeUInt32LE(8000, 28); // Bytes per second
  header.writeUInt16LE(1, 32); // Bytes per sample
  header.writeUInt16LE(8, 34); // Bits per sample
  header.write('data', 36);
  header.writeUInt32LE(samples, 40);
  return new Uint8Array(Buffer.concat([header, Buffer.alloc(samples, 128)]))
    .buffer;
}

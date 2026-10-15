import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { decodeAsciiRunnerEnvelope } from '../../functions/src/execution/runner-protocol';
import { collectAsciiEnvelopeOutput } from '../../functions/src/execution/provider-output';
const digest = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const input = digest(Buffer.from('owned inert input'));
function frame(count = 1, length = 1) {
  const b = Buffer.alloc(16 + count * (8 + length)); b.write('DSAJ0001'); b.writeUInt16BE(count, 8);
  for (let i = 0, at = 16; i < count; i++, at += 8 + length) {
    b.writeUInt16BE(i, at); b.writeUInt32BE(length, at + 4); b.fill(255, at + 8, at + 8 + length);
  } return b;
}
const envelope = (b = frame()) => `DSAB0001:${input}:${digest(b)}:${b.toString('base64')}\n`;
const stream = (parts: string[]) => new ReadableStream<string>({ start(c) { for (const p of parts) c.enqueue(p); c.close(); } });
describe('canonical ASCII transport', () => {
  it('retains invalid UTF8 child bytes without interpreting them', () => {
    expect([...decodeAsciiRunnerEnvelope(envelope(), input, ['case-0000'], new Uint8Array()).outputs[0]!.stdout]).toEqual([255]);
  });
  it('accepts the exact maximum envelope with unchanged payload bound', () => {
    const text = envelope(frame(256, 256)); expect(text.length).toBe(90276);
    const schedule = Array.from({length:256}, (_,i) => `case-${String(i).padStart(4,'0')}`);
    expect(decodeAsciiRunnerEnvelope(text,input,schedule,new Uint8Array()).payloadByteLength).toBe(65536);
  });
  it.each(['extra', '\n', '\r\n', '\ufffd', ' '])('rejects trailing data %s', suffix => {
    expect(() => decodeAsciiRunnerEnvelope(envelope()+suffix,input,['case-0000'],new Uint8Array())).toThrow();
  });
  it('rejects wrong input and frame digests, padding, stderr and oversize', () => {
    for (const text of [envelope().replace(input,'0'.repeat(64)), envelope().replace(digest(frame()),'0'.repeat(64)),
      envelope().replace('==\n','=\n'), 'a'.repeat(90277)]) {
      expect(() => decodeAsciiRunnerEnvelope(text,input,['case-0000'],new Uint8Array())).toThrow();
    }
    expect(() => decodeAsciiRunnerEnvelope(envelope(),input,['case-0000'],new Uint8Array([1]))).toThrow();
  });
  it('collects split ASCII without rewriting it', async () => {
    const text=envelope(); const result=await collectAsciiEnvelopeOutput(stream([text.slice(0,30),text.slice(30)]),stream([]),Date.now()+1000);
    expect(result.stdout).toBe(text); expect(result.bytes).toBe(text.length);
  });
  it('rejects nonASCII, shared overflow and empty chunk flooding', async () => {
    for (const [out,err] of [[['\ufffd'],[]],[['a'.repeat(90276)],['a']],[Array(4097).fill(''),[]]] as [string[],string[]][]) {
      await expect(collectAsciiEnvelopeOutput(stream(out),stream(err),Date.now()+1000)).rejects.toThrow();
    }
  });
  it('terminates stalled reads even when cancellation never settles', async () => {
    const stalled=()=>new ReadableStream<string>({cancel(){return new Promise(()=>{});}});
    await expect(collectAsciiEnvelopeOutput(stalled(),stalled(),Date.now()+20)).rejects.toThrow('PROVIDER_DEADLINE');
  });
});

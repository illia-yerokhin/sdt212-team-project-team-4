import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { Agent, fetch as undiciFetch } from "undici";
import { normalizeApiBaseUrl } from "./providerConfig";

const blockedV4 = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blockedV4.addSubnet(network, prefix, "ipv4");
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
const blockedV6 = new BlockList();
blockedV6.addSubnet("2001::", 23, "ipv6");
blockedV6.addSubnet("2001:db8::", 32, "ipv6");
blockedV6.addSubnet("2002::", 16, "ipv6");
blockedV6.addSubnet("3fff::", 20, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  return family === 4 ? !blockedV4.check(address, "ipv4")
    : family === 6 && globalV6.check(address, "ipv6") && !blockedV6.check(address, "ipv6");
}

export class ProviderConnectionError extends Error {
  statusCode = 400;
}

/** Resolve once, reject every private/special answer, then pin the approved address
 * into the TLS connection. Redirects cannot forward the credential elsewhere. */
export async function resolveProviderAddress(hostname: string) {
  const records = await lookup(hostname, { all: true, verbatim: true });
  if (!records.length || records.some(({ address }) => !isPublicAddress(address))) {
    throw new ProviderConnectionError("The API host must resolve only to public internet addresses. Local and private-network APIs are not supported.");
  }
  return records[0];
}

export function createProviderFetch(baseUrl: string): typeof fetch {
  const base = normalizeApiBaseUrl(baseUrl);
  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (![`${base}/models`, `${base}/chat/completions`].includes(url.href)) {
      throw new ProviderConnectionError("The API request does not match the configured provider endpoint.");
    }
    const timeout = AbortSignal.timeout(90_000);
    const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    // Include DNS in the request deadline, including caller cancellation.
    let cancelDns: (() => void) | undefined;
    const cancelled = new Promise<never>((_, reject) => {
      cancelDns = () => reject(new DOMException("Provider request cancelled or timed out.", "AbortError"));
      if (signal.aborted) cancelDns(); else signal.addEventListener("abort", cancelDns, { once: true });
    });
    let address;
    try { address = await Promise.race([resolveProviderAddress(url.hostname), cancelled]); }
    finally { if (cancelDns) signal.removeEventListener("abort", cancelDns); }
    const dispatcher = new Agent({
      connect: {
        timeout: 12_000,
        lookup: (_host, options, callback) => {
          if (options.all) callback(null, [address]);
          else callback(null, address.address, address.family);
        },
      },
    });
    try {
      const response = await undiciFetch(url, { ...init, signal, redirect: "error", dispatcher } as Parameters<typeof undiciFetch>[1]);
      // close() drains the outstanding response before releasing its sockets.
      void dispatcher.close().catch(() => undefined);
      return new Response(response.body as ReadableStream<Uint8Array> | null, {
        status: response.status, statusText: response.statusText, headers: Array.from(response.headers.entries()),
      });
    } catch (error) {
      await dispatcher.destroy();
      throw error;
    }
  };
}

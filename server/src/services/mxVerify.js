import dns from 'dns';

const dnsPromises = dns.promises;

export async function verifyDomainMX(domain) {
  if (!domain) return { mx_verified: false, records: [] };
  try {
    const records = await dnsPromises.resolveMx(domain);
    const sorted = records
      .sort((a, b) => a.priority - b.priority)
      .map((r) => r.exchange);
    return {
      mx_verified: sorted.length > 0,
      records: sorted.slice(0, 3),
    };
  } catch {
    return { mx_verified: false, records: [] };
  }
}

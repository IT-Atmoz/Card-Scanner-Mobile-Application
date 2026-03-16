import { ExtractedCard } from './cardExtractor';

export function parseQRData(raw: string): ExtractedCard {
  const text = raw.trim();

  // vCard format
  if (text.toUpperCase().includes('BEGIN:VCARD')) {
    return parseVCard(text);
  }

  // JSON format
  try {
    const json = JSON.parse(text);
    return {
      name: json.name || json.fullName || '',
      company: json.company || json.org || json.organization || '',
      position: json.position || json.title || json.jobTitle || '',
      email: json.email || '',
      phone: json.phone || json.tel || '',
      website: json.website || json.url || '',
      address: json.address || '',
    };
  } catch {}

  // Plain text — return as name fallback
  return {
    name: text.split('\n')[0] || text,
    company: '', position: '', email: '',
    phone: '', website: '', address: '',
  };
}

function parseVCard(vcard: string): ExtractedCard {
  const get = (key: string): string => {
    const regex = new RegExp(`^${key}[^:]*:(.+)$`, 'im');
    const match = vcard.match(regex);
    return match ? match[1].trim() : '';
  };

  // Handle N field: LAST;FIRST;MIDDLE → "FIRST LAST"
  const nField = get('N');
  let nameFromN = '';
  if (nField) {
    const parts = nField.split(';').map((p) => p.trim()).filter(Boolean);
    nameFromN = parts.length >= 2 ? `${parts[1]} ${parts[0]}`.trim() : parts[0] || '';
  }

  const fullName = get('FN') || nameFromN;

  // ADR field: ;;street;city;state;zip;country
  const adr = get('ADR');
  const address = adr
    ? adr.split(';').map((p) => p.trim()).filter(Boolean).join(', ')
    : '';

  return {
    name: fullName,
    company: get('ORG'),
    position: get('TITLE'),
    email: get('EMAIL'),
    phone: get('TEL'),
    website: get('URL'),
    address,
  };
}

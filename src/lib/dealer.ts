// Модель дилера (админка).
// contacts хранится как объект { phone, phone2, mobile, email } (фиксированные поля).
// logo — media_id (uuid); logoUrl — для превью (из apiUploadMedia или из публичного logo_url).

export interface DealerModel {
  id: string;
  country: string;
  region: string;
  city: string;
  name: string;
  description: string;
  logoId: string;
  logoUrl: string;
  phone: string;
  phone2: string;
  mobile: string;
  email: string;
  address: string;
  website: string;
  latitude: string;
  longitude: string;
  sortOrder: string;
  active: boolean;
  version: number;
}

export function emptyDealer(): DealerModel {
  return {
    id: '',
    country: '',
    region: '',
    city: '',
    name: '',
    description: '',
    logoId: '',
    logoUrl: '',
    phone: '',
    phone2: '',
    mobile: '',
    email: '',
    address: '',
    website: '',
    latitude: '',
    longitude: '',
    sortOrder: '',
    active: true,
    version: 0,
  };
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const numStr = (v: unknown): string => (typeof v === 'number' && Number.isFinite(v) ? String(v) : '');

export function dealerFromApi(d: Record<string, unknown>, logoUrlFallback = ''): DealerModel {
  const contacts = (d.contacts as Record<string, unknown>) ?? {};
  return {
    id: str(d.id),
    country: str(d.country),
    region: str(d.region),
    city: str(d.city),
    name: str(d.name),
    description: str(d.description),
    logoId: str(d.logo),
    logoUrl: logoUrlFallback,
    phone: str(contacts.phone),
    phone2: str(contacts.phone2),
    mobile: str(contacts.mobile),
    email: str(contacts.email),
    address: str(d.address),
    website: str(d.website),
    latitude: numStr(d.latitude),
    longitude: numStr(d.longitude),
    sortOrder: numStr(d.sort_order),
    active: d.active !== false,
    version: typeof d.version === 'number' ? d.version : 0,
  };
}

export function dealerToPayload(m: DealerModel) {
  const contacts: Record<string, unknown> = {};
  if (m.phone.trim()) contacts.phone = m.phone.trim();
  if (m.phone2.trim()) contacts.phone2 = m.phone2.trim();
  if (m.mobile.trim()) contacts.mobile = m.mobile.trim();
  if (m.email.trim()) contacts.email = m.email.trim();
  return {
    country: m.country.trim(),
    region: m.region.trim() || undefined,
    city: m.city.trim(),
    name: m.name.trim(),
    description: m.description.trim() || undefined,
    logo: m.logoId || undefined,
    contacts: Object.keys(contacts).length ? contacts : undefined,
    address: m.address.trim() || undefined,
    website: m.website.trim() || undefined,
    latitude: m.latitude.trim() ? Number(m.latitude) : undefined,
    longitude: m.longitude.trim() ? Number(m.longitude) : undefined,
    active: m.active,
    sort_order: m.sortOrder.trim() ? Number(m.sortOrder) : undefined,
  };
}
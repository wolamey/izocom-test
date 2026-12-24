import {
  ApiError,
  apiAdminCreateDealer,
  apiAdminDeleteDealer,
  apiAdminGetDealer,
  apiAdminListDealers,
  apiAdminUpdateDealer,
  apiDealers,
} from './api';
import { dealerFromApi, dealerToPayload, emptyDealer } from './dealer';
import type { DealerModel } from './dealer';

export async function listDealers(): Promise<DealerModel[]> {
  const res = await apiAdminListDealers({ page: 1, limit: 100 });
  return res.data.map((d) => dealerFromApi(d as unknown as Record<string, unknown>));
}

export async function loadDealer(id: string): Promise<DealerModel> {
  const d = await apiAdminGetDealer(id);
  // Попытаться получить logo_url из публичного API (если есть)
  let logoUrl = '';
  try {
    const pub = await apiDealers();
    const found = pub.find((p) => p.id === id);
    if (found && found.logo_url) logoUrl = found.logo_url;
  } catch { /* не критично */ }
  return dealerFromApi(d as unknown as Record<string, unknown>, logoUrl);
}

export async function createDealer(model: DealerModel): Promise<DealerModel> {
  const payload = dealerToPayload(model);
  const created = await apiAdminCreateDealer(payload);
  return dealerFromApi(created as unknown as Record<string, unknown>, model.logoUrl);
}

export async function updateDealer(model: DealerModel): Promise<DealerModel> {
  const payload = { ...dealerToPayload(model), version: model.version };
  const updated = await apiAdminUpdateDealer(model.id, payload).catch(async (e) => {
    if (e instanceof ApiError && e.status === 409) {
      const fresh = await apiAdminGetDealer(model.id);
      return apiAdminUpdateDealer(model.id, { ...dealerToPayload(model), version: fresh.version });
    }
    throw e;
  });
  return dealerFromApi(updated as unknown as Record<string, unknown>, model.logoUrl);
}

export async function deleteDealer(model: DealerModel): Promise<void> {
  if (!model.id) return;
  await apiAdminDeleteDealer(model.id, model.version);
}

export { emptyDealer };
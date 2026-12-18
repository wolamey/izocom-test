import {
  ApiError, apiAdminCreatePage, apiAdminGetPage, apiAdminPublishPage,
  apiAdminUpdatePage, apiPublicPage,
} from './api';
import type { AdminPageRead } from './api';
import { ENERGY_PAGE_SLUG, energyPageFromApi, energyPageToSections, emptyEnergyPage } from './energyPage';
import type { EnergyPageModel } from './energyPage';

const KNOWN_ENERGY_PAGE_ID = '';
const PAGE_ID_KEY = 'izocom_energy_page_id';

function getStoredId(): string | null { try { return localStorage.getItem(PAGE_ID_KEY); } catch { return null; } }
function storeId(id: string): void { try { localStorage.setItem(PAGE_ID_KEY, id); } catch { /* ignore */ } }
function clearId(): void { try { localStorage.removeItem(PAGE_ID_KEY); } catch { /* ignore */ } }
function candidateIds(): string[] {
  const ids: string[] = [];
  const s = getStoredId(); if (s) ids.push(s);
  if (KNOWN_ENERGY_PAGE_ID && !ids.includes(KNOWN_ENERGY_PAGE_ID)) ids.push(KNOWN_ENERGY_PAGE_ID);
  return ids;
}
async function tryAdminGet(id: string): Promise<AdminPageRead | null> {
  try { return await apiAdminGetPage(id); }
  catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
}

export async function loadEnergyModel(): Promise<EnergyPageModel> {
  for (const id of candidateIds()) {
    const page = await tryAdminGet(id);
    if (page) { storeId(page.id); return energyPageFromApi(page); }
  }
  try {
    const pub = await apiPublicPage(ENERGY_PAGE_SLUG);
    const page = await apiAdminGetPage(pub.id);
    storeId(page.id);
    return energyPageFromApi(page);
  } catch (e) {
    if (!(e instanceof ApiError) || (e.status !== 404 && e.status !== 422)) throw e;
  }
  return emptyEnergyPage();
}

export async function saveEnergyModel(model: EnergyPageModel, opts: { publish?: boolean } = {}): Promise<EnergyPageModel> {
  const sections = energyPageToSections(model);
  const title = model.title || 'Энергоэффективность';
  const slug = model.slug || ENERGY_PAGE_SLUG;
  let page: AdminPageRead;

  if (model.pageId) {
    page = await updateWithRetry(model.pageId, model.version, title, sections);
  } else {
    let existing: AdminPageRead | null = null;
    for (const id of candidateIds()) { existing = await tryAdminGet(id); if (existing) break; }
    if (existing) {
      page = await updateWithRetry(existing.id, existing.version, title, sections);
    } else {
      try {
        page = await apiAdminCreatePage({ slug, title, template: 'default', sections });
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          let found: AdminPageRead | null = null;
          for (const id of candidateIds()) { found = await tryAdminGet(id); if (found) break; }
          if (!found) throw new ApiError(409, 'Страница с таким адресом уже существует, но её id неизвестен.');
          page = await updateWithRetry(found.id, found.version, title, sections);
        } else throw e;
      }
    }
  }

  if (opts.publish && page.status !== 'published') {
    page = await apiAdminPublishPage(page.id, page.version);
  }
  storeId(page.id);
  return energyPageFromApi(page);
}

async function updateWithRetry(id: string, version: number, title: string, sections: ReturnType<typeof energyPageToSections>): Promise<AdminPageRead> {
  try {
    return await apiAdminUpdatePage(id, { version, title, sections });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      const fresh = await apiAdminGetPage(id);
      return apiAdminUpdatePage(id, { version: fresh.version, title, sections });
    }
    if (e instanceof ApiError && e.status === 404) clearId();
    throw e;
  }
}
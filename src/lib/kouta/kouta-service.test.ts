import { client } from '@/lib/http-client';
import { EMPTY_USER_PERMISSIONS } from '@/lib/permissions';
import { setConfiguration } from '@/lib/configuration/client-configuration';
import { buildConfiguration } from '@/lib/configuration/build-configuration';
import { afterEach, vi, expect, test, describe } from 'vitest';
import {
  getHaut,
  getHakukohdeFullName,
  getOpetuskieliCode,
} from './kouta-service';
import { Hakukohde } from './kouta-types';
import { useTranslations } from '../localization/useTranslations';
import { NDASH } from '../constants';

describe('Kouta: getOpetuskieliCode hakukohteelle', () => {
  test('returns null as code if hakukohde has none', async () => {
    expect(
      getOpetuskieliCode({ opetuskielet: new Set() } as Hakukohde),
    ).toBeNull();
  });

  test('returns fi as a code', async () => {
    expect(
      getOpetuskieliCode({
        opetuskielet: new Set(['en', 'sv', 'fi']),
      } as Hakukohde),
    ).toBe('fi');
  });

  test('returns sv as a code when fi is missing', async () => {
    expect(
      getOpetuskieliCode({ opetuskielet: new Set(['en', 'sv']) } as Hakukohde),
    ).toBe('sv');
  });

  test('returns en as code when fi and sv are missing', async () => {
    expect(
      getOpetuskieliCode({ opetuskielet: new Set(['en']) } as Hakukohde),
    ).toBe('en');
  });
});

describe('Kouta. getHakukohdeFullName', () => {
  test('returns full name with jarjestyspaikka', () => {
    const { translateEntity } = useTranslations();
    const hakukohde = {
      nimi: { fi: 'Tekniikan tohtoritutkinto 3+2' },
      jarjestyspaikkaHierarkiaNimi: { fi: 'Otaniemen kampus' },
    } as Hakukohde;
    expect(getHakukohdeFullName(hakukohde, translateEntity)).toBe(
      `Tekniikan tohtoritutkinto 3+2 ${NDASH} Otaniemen kampus`,
    );
  });

  test('returns full name with jarjestyspaikka after hakukohde name', () => {
    const { translateEntity } = useTranslations();
    const hakukohde = {
      nimi: { fi: 'Tekniikan tohtoritutkinto 3+2' },
      jarjestyspaikkaHierarkiaNimi: { fi: 'Otaniemen kampus' },
    } as Hakukohde;
    expect(getHakukohdeFullName(hakukohde, translateEntity, true)).toBe(
      'Otaniemen kampus, Tekniikan tohtoritutkinto 3+2',
    );
  });
});

describe('Kouta: hakujen käyttöoikeusrajaukset', () => {
  const ryhma = '1.2.246.562.28.123';
  const tarjoaja = '1.2.246.562.10.123';

  afterEach(() => vi.restoreAllMocks());

  test.each([
    { organizations: [ryhma], tarjoajat: [], ryhmat: [ryhma] },
    { organizations: [tarjoaja], tarjoajat: [tarjoaja], ryhmat: [] },
    {
      organizations: [tarjoaja, ryhma],
      tarjoajat: [tarjoaja],
      ryhmat: [ryhma],
    },
  ])(
    'rajaa haut oikeilla parametreilla: $organizations',
    async ({ organizations, tarjoajat, ryhmat }) => {
      setConfiguration(buildConfiguration());
      const spy = vi
        .spyOn(client, 'get')
        .mockResolvedValue({ data: [], headers: new Headers() });
      await getHaut({
        ...EMPTY_USER_PERMISSIONS,
        readOrganizations: organizations,
      });
      const url = new URL(String(spy.mock.calls[0]?.[0]));
      expect(url.pathname).toBe('/kouta-internal/haku/search');
      expect(url.searchParams.getAll('tarjoaja')).toEqual(tarjoajat);
      expect(url.searchParams.getAll('hakukohderyhmat')).toEqual(ryhmat);
      expect(url.searchParams.get('includeHakukohdeOids')).toBe('false');
    },
  );

  test('OPH CRUD hakee haut ilman organisaatio- tai ryhmärajausta', async () => {
    setConfiguration(buildConfiguration());
    const spy = vi
      .spyOn(client, 'get')
      .mockResolvedValue({ data: [], headers: new Headers() });
    await getHaut({
      ...EMPTY_USER_PERMISSIONS,
      hasOphCRUD: true,
      readOrganizations: [tarjoaja, ryhma],
    });
    const url = new URL(String(spy.mock.calls[0]?.[0]));
    expect(url.searchParams.has('tarjoaja')).toBe(false);
    expect(url.searchParams.has('hakukohderyhmat')).toBe(false);
  });

  test('ilman lukuoikeuksia ei haeta rajaamatonta hakulistausta', async () => {
    const spy = vi.spyOn(client, 'get');
    expect(await getHaut(EMPTY_USER_PERMISSIONS)).toEqual([]);
    expect(spy).not.toHaveBeenCalled();
  });
});

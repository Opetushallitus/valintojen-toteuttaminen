import { describe, it, expect } from 'vitest';
import { getVisibleHakuTabs } from './getVisibleHakuTabs';
import {
  EMPTY_HAKUKOHDERYHMA_PERMISSIONS,
  UserPermissions,
} from '@/lib/permissions';
import { OPH_ORGANIZATION_OID } from '@/lib/constants';

const TARJOAJA_OID = '1.2.3.4';

const NO_PERMISSION: UserPermissions = {
  readOrganizations: [],
  writeOrganizations: [],
  crudOrganizations: [],
  hasOphCRUD: false,
  sijoitteluPeruuntuneidenHyvaksyntaAllowed: false,
} as UserPermissions;

const READ_PERMISSION: UserPermissions = {
  readOrganizations: [TARJOAJA_OID],
  writeOrganizations: [],
  crudOrganizations: [],
  hasOphCRUD: false,
  sijoitteluPeruuntuneidenHyvaksyntaAllowed: false,
} as UserPermissions;

const CRUD_PERMISSION: UserPermissions = {
  readOrganizations: [TARJOAJA_OID],
  writeOrganizations: [TARJOAJA_OID],
  crudOrganizations: [TARJOAJA_OID],
  hasOphCRUD: false,
  sijoitteluPeruuntuneidenHyvaksyntaAllowed: false,
} as UserPermissions;

const OPH_PERMISSION: UserPermissions = {
  readOrganizations: [OPH_ORGANIZATION_OID],
  writeOrganizations: [OPH_ORGANIZATION_OID],
  crudOrganizations: [OPH_ORGANIZATION_OID],
  hasOphCRUD: true,
  sijoitteluPeruuntuneidenHyvaksyntaAllowed: false,
} as UserPermissions;

describe('getVisibleHakuTabs', () => {
  const tarjoajaOids = [TARJOAJA_OID];

  it("returns ['hakukohde', 'henkilo'] when has READ permission", () => {
    const result = getVisibleHakuTabs({
      hierarchyPermissions: READ_PERMISSION,
      tarjoajaOids,
      hasValintaryhma: false,
    });
    expect(result).toEqual(['hakukohde', 'henkilo']);
  });

  it('returns all tabs when has CRUD permissions and hasValintaryhma is true', () => {
    const result = getVisibleHakuTabs({
      hierarchyPermissions: CRUD_PERMISSION,
      tarjoajaOids,
      hasValintaryhma: true,
    });
    expect(result).toEqual([
      'hakukohde',
      'henkilo',
      'valintaryhma',
      'yhteisvalinnan-hallinta',
    ]);
  });

  it("returns only ['hakukohde', 'henkilo'] when has only READ and hasValintaryhma is true", () => {
    const result = getVisibleHakuTabs({
      hierarchyPermissions: READ_PERMISSION,
      tarjoajaOids,
      hasValintaryhma: true,
    });
    expect(result).toEqual(['hakukohde', 'henkilo']);
  });

  it('returns all tabs when OPH permission and hasValintaryhma is true', () => {
    const result = getVisibleHakuTabs({
      hierarchyPermissions: OPH_PERMISSION,
      tarjoajaOids,
      hasValintaryhma: true,
    });
    expect(result).toEqual([
      'hakukohde',
      'henkilo',
      'valintaryhma',
      'yhteisvalinnan-hallinta',
    ]);
  });

  it("doesn't return valintaryhma even with CRUD permissions when hasValintaryhma is false", () => {
    const result = getVisibleHakuTabs({
      hierarchyPermissions: CRUD_PERMISSION,
      tarjoajaOids,
      hasValintaryhma: false,
    });
    expect(result).toEqual(['hakukohde', 'henkilo', 'yhteisvalinnan-hallinta']);
  });

  it("doesn't return valintaryhma even with OPH permissions when hasValintaryhma is false", () => {
    const result = getVisibleHakuTabs({
      hierarchyPermissions: OPH_PERMISSION,
      tarjoajaOids,
      hasValintaryhma: false,
    });
    expect(result).toEqual(['hakukohde', 'henkilo', 'yhteisvalinnan-hallinta']);
  });

  it('returns empty array when no permissions', () => {
    const result = getVisibleHakuTabs({
      hierarchyPermissions: NO_PERMISSION,
      tarjoajaOids,
      hasValintaryhma: false,
    });
    expect(result).toEqual([]);
  });

  it("hides 'hakukohde' and 'henkilo' when valintojen toteuttaminen is blocked", () => {
    const result = getVisibleHakuTabs({
      hierarchyPermissions: CRUD_PERMISSION,
      tarjoajaOids,
      hasValintaryhma: true,
      valintojenToteuttaminenAllowed: false,
    });
    expect(result).toEqual(['valintaryhma', 'yhteisvalinnan-hallinta']);
  });
});

describe('hakukohderyhmäoikeudet', () => {
  it.each([
    { permission: 'READ', expected: ['hakukohde', 'henkilo'] },
    { permission: 'READ_UPDATE', expected: ['hakukohde', 'henkilo'] },
    {
      permission: 'CRUD',
      expected: ['hakukohde', 'henkilo'],
    },
  ])(
    'näyttää $permission-tason välilehdet ilman tarjoajaoikeuksia',
    ({ permission, expected }) => {
      expect(
        getVisibleHakuTabs({
          hierarchyPermissions: NO_PERMISSION,
          tarjoajaOids: [TARJOAJA_OID],
          hakukohderyhmaPermissions: {
            READ: ['kohde'],
            READ_UPDATE: permission !== 'READ' ? ['kohde'] : [],
            CRUD: permission === 'CRUD' ? ['kohde'] : [],
          },
          hasValintaryhma: true,
        }),
      ).toEqual(expected);
    },
  );

  it('ryhmän CRUD ja tarjoajan READ eivät anna valintaryhmä- tai hallintavälilehteä', () => {
    expect(
      getVisibleHakuTabs({
        hierarchyPermissions: READ_PERMISSION,
        tarjoajaOids: [TARJOAJA_OID],
        hakukohderyhmaPermissions: {
          READ: ['kohde'],
          READ_UPDATE: ['kohde'],
          CRUD: ['kohde'],
        },
        hasValintaryhma: true,
      }),
    ).toEqual(['hakukohde', 'henkilo']);
  });

  it('tarjoajan CRUD näyttää valintaryhmävälilehden myös ryhmäoikeuksien kanssa', () => {
    expect(
      getVisibleHakuTabs({
        hierarchyPermissions: CRUD_PERMISSION,
        tarjoajaOids: [TARJOAJA_OID],
        hakukohderyhmaPermissions: {
          ...EMPTY_HAKUKOHDERYHMA_PERMISSIONS,
          READ: ['kohde'],
        },
        hasValintaryhma: true,
      }),
    ).toEqual([
      'hakukohde',
      'henkilo',
      'valintaryhma',
      'yhteisvalinnan-hallinta',
    ]);
  });

  it('toisen haun ryhmäoikeudet eivät näytä tämän haun välilehtiä', () => {
    expect(
      getVisibleHakuTabs({
        hierarchyPermissions: {
          ...NO_PERMISSION,
          readOrganizations: ['1.2.246.562.28.123'],
          crudOrganizations: ['1.2.246.562.28.123'],
        },
        tarjoajaOids: [TARJOAJA_OID],
        hakukohderyhmaPermissions: EMPTY_HAKUKOHDERYHMA_PERMISSIONS,
        hasValintaryhma: true,
      }),
    ).toEqual([]);
  });

  it('huomioi toteuttamisen eston ja valintaryhmän puuttumisen myös ryhmäoikeuksilla', () => {
    expect(
      getVisibleHakuTabs({
        hierarchyPermissions: NO_PERMISSION,
        hakukohderyhmaPermissions: {
          READ: ['kohde'],
          READ_UPDATE: ['kohde'],
          CRUD: ['kohde'],
        },
        valintojenToteuttaminenAllowed: false,
        hasValintaryhma: false,
      }),
    ).toEqual([]);
  });
});

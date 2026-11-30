import {
  checkHasPermission,
  EMPTY_HAKUKOHDERYHMA_PERMISSIONS,
  HakukohderyhmaPermissions,
  UserPermissions,
} from '@/lib/permissions';
import { isTruthy } from 'remeda';

export const getVisibleHakuTabs = ({
  hierarchyPermissions,
  hakukohderyhmaPermissions = EMPTY_HAKUKOHDERYHMA_PERMISSIONS,
  tarjoajaOids = [],
  hasValintaryhma = false,
  valintojenToteuttaminenAllowed = true,
}: {
  hierarchyPermissions: UserPermissions;
  hakukohderyhmaPermissions?: HakukohderyhmaPermissions;
  tarjoajaOids?: Array<string>;
  hasValintaryhma?: boolean;
  valintojenToteuttaminenAllowed?: boolean;
}) => {
  const hasValinnatRead =
    hakukohderyhmaPermissions.READ.length > 0 ||
    checkHasPermission(tarjoajaOids, hierarchyPermissions, 'READ');

  const hasOrganisaatioCRUD = checkHasPermission(
    tarjoajaOids,
    hierarchyPermissions,
    'CRUD',
  );

  return [
    hasValinnatRead && valintojenToteuttaminenAllowed && 'hakukohde',
    hasValinnatRead && valintojenToteuttaminenAllowed && 'henkilo',
    // Hakukohderyhmäoikeus ei anna valintaryhmän vastuuorganisaation oikeuksia.
    hasValintaryhma && hasOrganisaatioCRUD && 'valintaryhma',
    // Haun yhteiset hallintatoiminnot edellyttävät organisaatiokohtaista oikeutta.
    hasOrganisaatioCRUD && 'yhteisvalinnan-hallinta',
  ].filter(isTruthy);
};

import { HierarchyUserPermissions } from '../permissions';
import { queryOptions } from '@tanstack/react-query';
import {
  getHakukohteenValinnanvaiheet,
  getLaskentakaava,
  getValintatapajononAktiivisetJarjestyskriteerit,
  getValintaryhmat,
} from './valintaperusteet-service';

export const queryOptionsGetLaskentakaava = (laskentakaavaId: number) => {
  return queryOptions({
    queryKey: ['getLaskentakaava', laskentakaavaId],
    queryFn: () => getLaskentakaava(laskentakaavaId),
  });
};

export const queryOptionsGetValintatapajononAktiivisetJarjestyskriteerit = (
  valintatapajonoOid: string,
) => {
  return queryOptions({
    queryKey: [
      'getValintatapajononAktiivisetJarjestyskriteerit',
      valintatapajonoOid,
    ],
    queryFn: () =>
      getValintatapajononAktiivisetJarjestyskriteerit(valintatapajonoOid),
  });
};

export const queryOptionsGetHakukohteenValinnanvaiheet = (
  hakukohdeOid: string,
) => {
  return queryOptions({
    queryKey: ['getHakukohteenValinnanvaiheet', hakukohdeOid],
    queryFn: () => getHakukohteenValinnanvaiheet(hakukohdeOid),
  });
};

export const queryOptionsGetValintaryhmat = (
  hakuOid: string,
  userPermissions: HierarchyUserPermissions,
) =>
  queryOptions({
    queryKey: ['getValintaryhmat', hakuOid, userPermissions],
    queryFn: () => getValintaryhmat(hakuOid, userPermissions),
  });

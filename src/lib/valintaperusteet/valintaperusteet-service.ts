import { client } from '../http-client';
import {
  Valinnanvaihe,
  ValinnanvaiheTyyppi,
  ValintakoeAvaimet,
  Valintakoe,
  ValintakoeInputTyyppi,
  Valintaryhma,
  Valintatapajono,
  ValintaryhmaHakukohteilla,
  ValintaperusteetJarjestyskriteeri,
  Laskentakaava,
} from './valintaperusteet-types';
import { isDefined, sort } from 'remeda';
import { getConfiguration } from '@/lib/configuration/client-configuration';
import { getConfigUrl } from '@/lib/configuration/configuration-utils';
import { HierarchyUserPermissions } from '@/lib/permissions';
import { byLocaleCompare } from '@/lib/localization/translation-utils';

export const getValintaryhma = async (
  hakukohdeOid: string,
): Promise<Valintaryhma> => {
  const configuration = getConfiguration();
  const response = await client.get<Valintaryhma>(
    `${configuration.routes.valintaperusteetService.valintaperusteetUrl}hakukohde/${hakukohdeOid}/valintaryhma`,
  );
  return { nimi: response.data.nimi, oid: response.data.oid };
};

type ValinnanvaiheModel = {
  oid: string;
  nimi: string;
  aktiivinen: boolean;
  hasValisijoittelu: boolean;
  valinnanVaiheTyyppi: string;
  jonot: Array<{
    nimi: string;
    oid: string;
    aktiivinen: boolean;
    valisijoittelu: boolean;
    eiLasketaPaivamaaranJalkeen: string;
    prioriteetti: number;
    kaytetaanValintalaskentaa: boolean;
    automaattinenSijoitteluunSiirto: boolean;
    siirretaanSijoitteluun: boolean;
    valmisSijoiteltavaksi: boolean;
  }>;
};

const convertValinnanvaihe = (vaihe: ValinnanvaiheModel): Valinnanvaihe => {
  const tyyppi =
    vaihe.valinnanVaiheTyyppi == 'VALINTAKOE'
      ? ValinnanvaiheTyyppi.VALINTAKOE
      : ValinnanvaiheTyyppi.TAVALLINEN;
  const jonot: Array<Valintatapajono> = vaihe.jonot
    .filter((jono) => jono.aktiivinen)
    .map((jono) => {
      const eiLasketaPaivamaaranJalkeen = jono.eiLasketaPaivamaaranJalkeen
        ? new Date(jono.eiLasketaPaivamaaranJalkeen)
        : undefined;
      return {
        oid: jono.oid,
        nimi: jono.nimi,
        prioriteetti: jono.prioriteetti,
        eiLasketaPaivamaaranJalkeen,
        kaytetaanValintalaskentaa: jono.kaytetaanValintalaskentaa,
        automaattinenSijoitteluunSiirto: jono.automaattinenSijoitteluunSiirto,
        siirretaanSijoitteluun: jono.siirretaanSijoitteluun,
        valmisSijoiteltavaksi: jono.valmisSijoiteltavaksi,
      };
    })
    .sort((j1, j2) => j1.prioriteetti - j2.prioriteetti);
  return {
    nimi: vaihe.nimi,
    aktiivinen: vaihe.aktiivinen,
    valisijoittelu: vaihe.hasValisijoittelu,
    tyyppi,
    oid: vaihe.oid,
    jonot,
  };
};

export const getHakukohteenValinnanvaiheet = async (
  hakukohdeOid: string,
): Promise<Array<Valinnanvaihe>> => {
  const configuration = getConfiguration();
  const response = await client.get<Array<ValinnanvaiheModel>>(
    `${configuration.routes.valintaperusteetService.valintaperusteetUrl}hakukohde/${hakukohdeOid}/valinnanvaihe?withValisijoitteluTieto=true`,
  );
  return response.data.map(convertValinnanvaihe);
};

const determineValintaKoeInputTyyppi = (
  tunniste: string,
  funktioTyyppi: string,
  arvot: Array<string> | null,
): ValintakoeInputTyyppi => {
  if (
    funktioTyyppi === 'TOTUUSARVOFUNKTIO' ||
    (arvot &&
      arvot.length === 2 &&
      arvot.indexOf('true') != -1 &&
      arvot.indexOf('false') != -1)
  ) {
    if (tunniste.includes('kielikoe')) {
      return ValintakoeInputTyyppi.BOOLEAN_ACCEPTED;
    }
    return ValintakoeInputTyyppi.BOOLEAN;
  }
  if (arvot && arvot.length > 0) {
    return ValintakoeInputTyyppi.SELECT;
  }
  return ValintakoeInputTyyppi.INPUT;
};

export const getValintakoeAvaimetHakukohteelle = async (
  hakukohdeOid: string,
): Promise<Array<ValintakoeAvaimet>> => {
  const configuration = getConfiguration();
  const { data } = await client.get<
    Array<{
      tunniste: string;
      arvot: Array<string> | null;
      kuvaus: string;
      max?: string | null;
      min?: string | null;
      osallistuminenTunniste: string;
      vaatiiOsallistumisen: boolean;
      funktiotyyppi: string;
    }>
  >(
    `${configuration.routes.valintaperusteetService.valintaperusteetUrl}hakukohde/avaimet/${hakukohdeOid}`,
  );
  const kokeet = data.map((koe) => {
    const inputTyyppi = determineValintaKoeInputTyyppi(
      koe.tunniste,
      koe.funktiotyyppi,
      koe.arvot,
    );
    return {
      tunniste: koe.tunniste,
      osallistuminenTunniste: koe.osallistuminenTunniste,
      kuvaus: koe.kuvaus,
      arvot: koe.arvot ?? undefined,
      max: koe.max ?? undefined,
      min: koe.min ?? undefined,
      vaatiiOsallistumisen: koe.vaatiiOsallistumisen,
      inputTyyppi,
    };
  });
  // Järjestetään kokeet kuvauksen mukaan, jotta järjestys on sama kaikissa näkymissä
  return sort(kokeet, byLocaleCompare('kuvaus'));
};

export const getValintakoeAvaimetHakukohteille = async ({
  hakukohdeOids,
}: {
  hakukohdeOids: Array<string>;
}) => {
  const avaimet = await Promise.all(
    hakukohdeOids.map((hakukohdeOid) =>
      getValintakoeAvaimetHakukohteelle(hakukohdeOid),
    ),
  );

  return Object.fromEntries(
    hakukohdeOids.map((hakukohdeOid, index) => {
      return [hakukohdeOid, avaimet[index]];
    }),
  );
};

export const getValintakokeet = async (hakukohdeOid: string) => {
  const configuration = getConfiguration();
  const response = await client.get<Array<Valintakoe>>(
    getConfigUrl(
      configuration.routes.valintaperusteetService.hakukohdeValintakokeetUrl,
      {
        hakukohdeOid,
      },
    ),
  );
  return response.data;
};

type ValintaryhmaHakukohteillaResponse = {
  hakuOid: string | null;
  oid: string;
  nimi: string;
  hakukohdeViitteet: Array<{ oid: string }>;
  alavalintaryhmat: Array<ValintaryhmaHakukohteillaResponse>;
  vastuuorganisaatio: { oid: string; parentOidPath: string } | null;
};

function sortRyhmatByName(
  ryhmat: Array<ValintaryhmaHakukohteilla>,
): Array<ValintaryhmaHakukohteilla> {
  return sort(ryhmat, byLocaleCompare('nimi'));
}

function mapValintaryhma(
  ryhma: ValintaryhmaHakukohteillaResponse,
  userPermissions: HierarchyUserPermissions,
  parentOid: string | null = null,
): ValintaryhmaHakukohteilla {
  const sortedAlaryhmat = sortRyhmatByName(
    ryhma.alavalintaryhmat.map((avr) =>
      mapValintaryhma(avr, userPermissions, ryhma.oid),
    ),
  );
  const userHasWriteAccess =
    userPermissions.hasOphCRUD ||
    (isDefined(ryhma.vastuuorganisaatio) &&
      userPermissions.writeOrganizations.includes(
        ryhma.vastuuorganisaatio?.oid ?? 'EI_VASTUUORGANISAATIOTA',
      ));
  return {
    oid: ryhma.oid,
    nimi: ryhma.nimi,
    parentOid,
    hakukohteet: ryhma.hakukohdeViitteet.map((h) => h.oid),
    userHasWriteAccess,
    alaValintaryhmat: sortedAlaryhmat,
  };
}

// Backend rajaa hakukohdeviitteet valittuun hakuun. Ilman hakua olevat
// ryhmäpuut voivat silti tulla vastauksessa tyhjinä.
function hasHakukohteita(ryhma: ValintaryhmaHakukohteillaResponse): boolean {
  return (
    ryhma.hakukohdeViitteet.length > 0 ||
    ryhma.alavalintaryhmat.some(hasHakukohteita)
  );
}

function hasOrganizationPermissionToValintaryhma(
  ryhma: ValintaryhmaHakukohteillaResponse,
  organizations: Array<string>,
): boolean {
  return (
    (isDefined(ryhma.vastuuorganisaatio) &&
      organizations.includes(
        ryhma.vastuuorganisaatio?.oid ?? 'EI_VASTUUORGANISAATIOTA',
      )) ||
    ryhma.alavalintaryhmat.some((avr) =>
      hasOrganizationPermissionToValintaryhma(avr, organizations),
    )
  );
}

export const getValintaryhmat = async (
  hakuOid: string,
  userPermissions: HierarchyUserPermissions,
): Promise<{
  muutRyhmat: Array<ValintaryhmaHakukohteilla>;
  hakuRyhma: ValintaryhmaHakukohteilla | null;
}> => {
  const configuration = getConfiguration();
  const response = await client.get<Array<ValintaryhmaHakukohteillaResponse>>(
    `${configuration.routes.valintaperusteetService.valintaryhmatHakukohteilla}/${hakuOid}`,
  );
  const hakuRyhma = response.data.find(
    (r) =>
      r.hakuOid === hakuOid &&
      (userPermissions.hasOphCRUD ||
        hasOrganizationPermissionToValintaryhma(
          r,
          userPermissions.writeOrganizations,
        )),
  );
  const muutRyhmat = (
    hakuRyhma?.alavalintaryhmat.map((vr) =>
      mapValintaryhma(vr, userPermissions),
    ) ?? []
  ).concat(
    response.data
      .filter(
        (r) =>
          r.hakuOid == null &&
          (userPermissions.hasOphCRUD ||
            hasOrganizationPermissionToValintaryhma(
              r,
              userPermissions.writeOrganizations,
            )) &&
          hasHakukohteita(r),
      )
      .map((vr) => mapValintaryhma(vr, userPermissions)),
  );
  return {
    hakuRyhma: hakuRyhma ? mapValintaryhma(hakuRyhma, userPermissions) : null,
    muutRyhmat: sortRyhmatByName(muutRyhmat),
  };
};

export const onkoHaullaValintaryhma = async (
  hakuOid: string,
): Promise<boolean> => {
  const configuration = getConfiguration();
  return (
    await client.get<boolean>(
      getConfigUrl(
        configuration.routes.valintaperusteetService.onkoHaullaValintaryhma,
        {
          hakuOid,
        },
      ),
    )
  ).data;
};

export async function siirraTaiPoistaValintatapajonoAutomaattisestaSijoittelusta(
  valintatapajonoOid: string,
  jonoSijoitellaan: boolean,
) {
  const configuration = getConfiguration();
  const { data: updatedJono } = await client.post<{ prioriteetti: number }>(
    // Miksi samat parametrit välitetään sekä URL:ssä että bodyssa?
    getConfigUrl(
      configuration.routes.valintaperusteetService.automaattinenSiirtoUrl,
      {
        valintatapajonoOid,
        status: jonoSijoitellaan,
      },
    ),
    {},
    {
      cache: 'no-cache',
    },
  );
  return updatedJono;
}

// Palauttaa valintatapajonon aktiiviset järjestyskriteerit prioriteettijärjestyksessä.
// Laskenta ohittaa ei-aktiiviset järjestyskriteerit, joten n:s aktiivinen järjestyskriteeri
// vastaa valintalaskennan n:ttä järjestyskriteeriä (esim. valintalaskentahistoriassa).
export const getValintatapajononAktiivisetJarjestyskriteerit = async (
  valintatapajonoOid: string,
): Promise<Array<ValintaperusteetJarjestyskriteeri>> => {
  const configuration = getConfiguration();
  const { data } = await client.get<Array<ValintaperusteetJarjestyskriteeri>>(
    `${configuration.routes.valintaperusteetService.valintaperusteetUrl}valintatapajono/${valintatapajonoOid}/jarjestyskriteeri`,
  );
  return data.filter((jarjestyskriteeri) => jarjestyskriteeri.aktiivinen);
};

// Haetaan laskentakaavan perustiedot (nimi ja kuvaus) ilman funktiopuuta.
// Laskentakaavan nimeä käytetään laskennassa järjestyskriteerin nimenä.
export const getLaskentakaava = async (
  laskentakaavaId: number,
): Promise<Laskentakaava> => {
  const configuration = getConfiguration();
  const { data } = await client.get<Laskentakaava>(
    `${configuration.routes.valintaperusteetService.valintaperusteetUrl}laskentakaava/${laskentakaavaId}?funktiopuu=false`,
  );
  return { id: data.id, nimi: data.nimi, kuvaus: data.kuvaus };
};

export const buildLinkToJarjestyskriteeri = ({
  hakukohdeOid,
  valinnanvaiheOid,
  valintatapajonoOid,
  jarjestyskriteeriOid,
}: {
  hakukohdeOid: string;
  valinnanvaiheOid: string;
  valintatapajonoOid: string;
  jarjestyskriteeriOid: string;
}) =>
  `valintaperusteet-ui/app/index.html#/hakukohde/${hakukohdeOid}/valinnanvaihe/${valinnanvaiheOid}/valintatapajono/${valintatapajonoOid}/jarjestyskriteeri/${jarjestyskriteeriOid}`;

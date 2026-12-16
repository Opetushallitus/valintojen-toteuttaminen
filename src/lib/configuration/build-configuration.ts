export type ConfigurationOptions = {
  domain?: string;
  loginUrl?: string;
  sessionCookie?: string;
};

// Huom: Tässä tiedostossa ei saa viitata import.meta.env:iin, koska
// Playwright-testit importtaavat tämän ja Playwrightin TS-kääntäjä ei tue sitä.
// Ympäristökohtainen domain välitetään parametrina (ks. load-configuration.ts).
export function buildConfiguration({
  domain = 'https://localhost:3404',
  loginUrl,
  sessionCookie,
}: ConfigurationOptions = {}) {
  return {
    domain: domain,
    routes: {
      yleiset: {
        raamitUrl: `${domain}/virkailija-raamit/apply-raamit.js`,
        loginUrl: loginUrl ?? `${domain}/cas/login`,
        sessionCookie: sessionCookie ?? 'JSESSIONID',
        kayttoikeusUrl: `${domain}/kayttooikeus-service/henkilo/current/omattiedot`,
        asiointiKieliUrl: `${domain}/oppijanumerorekisteri-service/henkilo/current/asiointiKieli`,
        usersDetails: `${domain}/oppijanumerorekisteri-service/henkilo/henkiloPerustietosByHenkiloOidList`,
        lokalisointiUrl: `${domain}/lokalisointi/tolgee`,
        ohjausparametritUrl: `${domain}/ohjausparametrit-service/api/v1/rest/parametri/{hakuOid}`,
        organisaatioHierarkiaUrl: `${domain}/organisaatio-service/api/hierarkia/hae`,
      },
      koodisto: {
        kooditUrl: `${domain}/koodisto-service/rest/codeelement/codes/{koodisto}`,
        koodiUrl: `${domain}/koodisto-service/rest/codeelement/latest/{codeElementUri}`,
      },
      koutaInternal: {
        koutaInternalLogin: `${domain}/kouta-internal/auth/login`,
        hakuUrl: `${domain}/kouta-internal/haku/{hakuOid}`,
        hautUrl: `${domain}/kouta-internal/haku/search?includeHakukohdeOids=false`,
        hakukohteetUrl: `${domain}/kouta-internal/hakukohde/search?all=false&haku={hakuOid}`,
        hakukohdeUrl: `${domain}/kouta-internal/hakukohde/{hakukohdeOid}`,
      },
      kouta: {
        hakuLinkUrl: `${domain}/kouta/haku/{hakuOid}`,
        hakukohdeLinkUrl: `${domain}/kouta/hakukohde/{hakukohdeOid}`,
      },
      henkiloUi: {
        oppijaLinkUrl: `${domain}/henkilo-ui/oppija/{hakijaOid}?permissionCheckService=ATARU`,
        virkailijaLinkUrl: `${domain}/henkilo-ui/virkailija/{henkiloOid}`,
      },
      valintaperusteetUi: {
        valintaryhmaLinkUrl: `${domain}/valintaperusteet-ui/app/index.html#/valintaryhma/{valintaryhmaOid}`,
        hakukohdeLinkUrl: `${domain}/valintaperusteet-ui/app/index.html#/hakukohde/{hakukohdeOid}`,
        jarjestyskriteeriLinkUrl: `${domain}/valintaperusteet-ui/app/index.html#/hakukohde/{hakukohdeOid}/valinnanvaihe/{valinnanvaiheOid}/valintatapajono/{valintatapajonoOid}/jarjestyskriteeri/{jarjestyskriteeriOid}`,
      },
      viestintapalveluUi: {
        kirjelahetysLinkUrl: `${domain}/viestintapalvelu-ui/#/reportLetters/{letterBatchId}`,
        viestilahetysLinkUrl: `${domain}/viestintapalvelu-ui/#/reportMessages/view/{groupEmailId}`,
      },
      valintaperusteetService: {
        valintaperusteetUrl: `${domain}/valintaperusteet-service/resources/`,
        automaattinenSiirtoUrl: `${domain}/valintaperusteet-service/resources/V2valintaperusteet/{valintatapajonoOid}/automaattinenSiirto?status={status}`,
        hakukohdeValintakokeetUrl: `${domain}/valintaperusteet-service/resources/hakukohde/{hakukohdeOid}/valintakoe`,
        valintaryhmatHakukohteilla: `${domain}/valintaperusteet-service/resources/puu/haku`,
        onkoHaullaValintaryhma: `${domain}/valintaperusteet-service/resources/valintaryhma/onko-haulla-valintaryhmia/{hakuOid}`,
      },
      ataru: {
        ataruEditoriLogin: `${domain}/lomake-editori/auth/cas`,
        hakemuksetUrl: `${domain}/lomake-editori/api/external/valinta-ui`,
        editoriHakemusLinkUrl: `${domain}/lomake-editori/applications/search?term={hakemusOid}`,
      },
      valintalaskentaService: {
        valintalaskentaServiceLogin: `${domain}/valintalaskenta-laskenta-service/auth/login`,
        valintalaskentaServiceUrl: `${domain}/valintalaskenta-laskenta-service/resources/`,
        valintalaskentakerrallaUrl: `${domain}/valintalaskenta-laskenta-service/resources/valintalaskentakerralla`,
        hakemuksenValintalaskennanTuloksetUrl: `${domain}/valintalaskenta-laskenta-service/resources/hakemus/{hakuOid}/{hakemusOid}`,
        hakukohteenValintalaskennanTuloksetUrl: `${domain}/valintalaskenta-laskenta-service/resources/hakukohde/{hakukohdeOid}/valinnanvaihe`,
        lasketutHakukohteet: `${domain}/valintalaskenta-laskenta-service/resources/haku/{hakuOid}/lasketut-hakukohteet`,
        hakukohdeHakijaryhmatUrl: `${domain}/valintalaskenta-laskenta-service/resources/hakukohde/{hakukohdeOid}/hakijaryhma`,
        seurantaUrl: `${domain}/valintalaskenta-laskenta-service/resources/seuranta/yhteenveto/`,
        seurantaKaikilleUrl: `${domain}/valintalaskenta-laskenta-service/resources/seuranta/yhteenvetokaikillelaskennoille`,
        valmisSijoiteltavaksiUrl: `${domain}/valintalaskenta-laskenta-service/resources/valintatapajono/{valintatapajonoOid}/valmissijoiteltavaksi?status={status}`,
        getHarkinnanvaraisetTilatUrl: `${domain}/valintalaskenta-laskenta-service/resources/harkinnanvarainenhyvaksynta/haku/{hakuOid}/hakukohde/{hakukohdeOid}`,
        setHarkinnanvaraisetTilatUrl: `${domain}/valintalaskenta-laskenta-service/resources/harkinnanvarainenhyvaksynta`,
        jarjestyskriteeritMuokkausUrl: `${domain}/valintalaskenta-laskenta-service/resources/valintatapajono/{valintatapajonoOid}/{hakemusOid}/jonosija/jarjestyskriteerit`,
        jarjestyskriteeriPoistoUrl: `${domain}/valintalaskenta-laskenta-service/resources/valintatapajono/{valintatapajonoOid}/{hakemusOid}/{jarjestyskriteeriPrioriteetti}/jonosija`,
        jonosijaHistoriaUrl: `${domain}/valintalaskenta-laskenta-service/resources/jonosijahistoria/{valintatapajonoOid}/{hakemusOid}`,
      },
      suorituspalvelu: {
        harkinnanvaraisuudetHakemuksilleUrl: `${domain}/suorituspalvelu/api/v1/valinnat/harkinnanvaraisuus`,
      },
      valintalaskentakoostepalvelu: {
        valintalaskentaKoostePalveluLogin: `${domain}/valintalaskentakoostepalvelu/cas/login`,
        valintalaskentaKoostePalveluUrl: `${domain}/valintalaskentakoostepalvelu/resources/`,
        koostetutPistetiedotHakukohteelleUrl: `${domain}/valintalaskentakoostepalvelu/resources/pistesyotto/koostetutPistetiedot/haku/{hakuOid}/hakukohde/{hakukohdeOid}`,
        koostetutPistetiedotHakemukselleUrl: `${domain}/valintalaskentakoostepalvelu/resources/pistesyotto/koostetutPistetiedot/hakemus/{hakemusOid}`,
        valintalaskennanTulosExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/valintalaskentaexcel/valintalaskennantulos/aktivoi?hakukohdeOid={hakukohdeOid}`,
        startExportValintatapajonoTulosExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/valintatapajonolaskenta/vienti`,
        startImportValintatapajonoTulosExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/valintatapajonolaskenta/tuonti`,
        sijoittelunTulosExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/valintalaskentaexcel/sijoitteluntulos/aktivoi`,
        sijoittelunTulosHaulleExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/sijoitteluntuloshaulle/taulukkolaskennat`,
        valintakoeOsallistumisetUrl: `${domain}/valintalaskentakoostepalvelu/resources/valintakoe/hakutoive/{hakukohdeOid}`,
        startExportValintakoeExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/valintalaskentaexcel/valintakoekutsut/aktivoi`,
        startExportValintakoeOsoitetarratUrl: `${domain}/valintalaskentakoostepalvelu/resources/viestintapalvelu/osoitetarrat/aktivoi`,
        startExportOsoitetarratHakemuksilleUrl: `${domain}/valintalaskentakoostepalvelu/resources/viestintapalvelu/osoitetarrat/hakemuksille/aktivoi`,
        startExportOsoitetarratSijoittelussaHyvaksytyilleUrl: `${domain}/valintalaskentakoostepalvelu/resources/viestintapalvelu/osoitetarrat/sijoittelussahyvaksytyille/aktivoi`,
        startExportOsoitetarratHaulleUrl: `${domain}/valintalaskentakoostepalvelu/resources/sijoitteluntuloshaulle/osoitetarrat`,
        startExportPistesyottoExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/pistesyotto/vienti`,
        kirjepohjat: `${domain}/valintalaskentakoostepalvelu/resources/proxy/viestintapalvelu/template/getHistory?templateName={templateName}&languageCode={language}&oid={tarjoajaOid}&tag={tag}&applicationPeriod={hakuOid}`,
        tuloskirjeidenMuodostuksenTilanneUrl: `${domain}/valintalaskentakoostepalvelu/resources/proxy/viestintapalvelu/count/haku/{hakuOid}`,
        julkaiseTuloskirjeetUrl: `${domain}/valintalaskentakoostepalvelu/resources/proxy/viestintapalvelu/publish/haku/{hakuOid}`,
        hyvaksymiskirjeetUrl: `${domain}/valintalaskentakoostepalvelu/resources/viestintapalvelu/hyvaksymiskirjeet/aktivoi`,
        dokumenttiSeurantaUrl: `${domain}/valintalaskentakoostepalvelu/resources/dokumentinseuranta/{uuid}`,
        eihyvaksymiskirjeetUrl: `${domain}/valintalaskentakoostepalvelu/resources/viestintapalvelu/hakukohteessahylatyt/aktivoi`,
        jalkiohjauskirjeetUrl: `${domain}/valintalaskentakoostepalvelu/resources/viestintapalvelu/jalkiohjauskirjeet/aktivoi`,
        lahetaEPostiUrl: `${domain}/valintalaskentakoostepalvelu/resources/viestintapalvelu/securelinkit/aktivoi`,
        kirjeenEsikatseluLinkUrl: `${domain}/valintalaskentakoostepalvelu/resources/viestintapalvelu/securelinkit/esikatselu?hakuOid={hakuOid}&kirjeenTyyppi={kirjeenTyyppi}&asiointikieli={asiointikieli}`,
        dokumentitUrl: `${domain}/valintalaskentakoostepalvelu/resources/dokumentit/{tyyppi}/{hakukohdeOid}`,
        dokumenttiProsessiUrl: `${domain}/valintalaskentakoostepalvelu/resources/dokumenttiprosessi/{id}`,
        lataaDokumenttiUrl: `${domain}/valintalaskentakoostepalvelu/resources/dokumentit/lataa/{dokumenttiId}`,
        startImportPistesyottoUrl: `${domain}/valintalaskentakoostepalvelu/resources/pistesyotto/tuonti`,
        myohastyneetHakemuksetUrl: `${domain}/valintalaskentakoostepalvelu/resources/proxy/valintatulosservice/myohastyneet/haku/{hakuOid}/hakukohde/{hakukohdeOid}`,
        hakijanTilatValintatapajonolleUrl: `${domain}/valintalaskentakoostepalvelu/resources/proxy/valintatulosservice/tilahakijalle/haku/{hakuOid}/hakukohde/{hakukohdeOid}/valintatapajono/{valintatapajonoOid}`,
        startImportValinnanTulosUrl: `${domain}/valintalaskentakoostepalvelu/resources/erillishaku/tuonti/ui`,
        startImportValinnanTulosExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/erillishaku/tuonti`,
        startExportValinnanTulosExcelUrl: `${domain}/valintalaskentakoostepalvelu/resources/erillishaku/vienti`,
        hakukohteidenSuodatustiedotUrl: `${domain}/valintalaskentakoostepalvelu/resources/valintojen-toteuttaminen/haku/{hakuOid}/valintatiedot-hakukohteittain`,
        haunParametrit: `${domain}/valintalaskentakoostepalvelu/resources/parametrit/{hakuOid}`,
        sijoittelunVastaanottoTilatUrl: `${domain}/valintalaskentakoostepalvelu/resources/proxy/valintatulosservice/haku/{hakuOid}/hakemusOid/{hakemusOid}`,
      },
      valintaTulosService: {
        valintaTulosServiceLogin: `${domain}/valinta-tulos-service/auth/login`,
        valintaTulosServiceUrl: `${domain}/valinta-tulos-service/auth/`,
        hakemuksenSijoitteluajonTuloksetUrl: `${domain}/valinta-tulos-service/auth/sijoittelu/{hakuOid}/sijoitteluajo/latest/hakemus/{hakemusOid}`,
        valinnanTulosMuokkausUrl: `${domain}/valinta-tulos-service/auth/valinnan-tulos/{valintatapajonoOid}`,
        hakemuksenValinnanTulosUrl: `${domain}/valinta-tulos-service/auth/valinnan-tulos/hakemus/?hakemusOid={hakemusOid}`,
        vastaanottopostiHakemukselleUrl: `${domain}/valinta-tulos-service/auth/emailer/run/hakemus/{hakemusOid}`,
        vastaanottopostiHakukohteelleUrl: `${domain}/valinta-tulos-service/auth/emailer/run/hakukohde/{hakukohdeOid}`,
        vastaanottopostiJonolleUrl: `${domain}/valinta-tulos-service/auth/emailer/run/hakukohde/{hakukohdeOid}/valintatapajono/{valintatapajonoOid}`,
        muutoshistoriaHakemukselleUrl: `${domain}/valinta-tulos-service/auth/muutoshistoria?valintatapajonoOid={valintatapajonoOid}&hakemusOid={hakemusOid}`,
        hakukohteenValinnanTulosUrl: `${domain}/valinta-tulos-service/auth/valinnan-tulos?hakuOid={hakuOid}&hakukohdeOid={hakukohdeOid}`,
        sijoittelunTuloksenPerustiedotHaulleUrl: `${domain}/valinta-tulos-service/auth/sijoittelu/{hakuOid}/sijoitteluajo/latest/perustiedot`,
      },
      sijoittelu: {
        kaynnistaSijoittelu: `${domain}/sijoittelu-service/resources/koostesijoittelu/aktivoi?hakuOid={hakuOid}`,
        sijoittelunStatus: `${domain}/sijoittelu-service/resources/koostesijoittelu/status/{hakuOid}`,
        getAjastettuSijoittelu: `${domain}/sijoittelu-service/resources/koostesijoittelu/jatkuva?hakuOid={hakuOid}`,
        createAjastettuSijoittelu: `${domain}/sijoittelu-service/resources/koostesijoittelu/jatkuva`,
        updateAjastettuSijoittelu: `${domain}/sijoittelu-service/resources/koostesijoittelu/jatkuva/paivita`,
        deleteAjastettuSijoittelu: `${domain}/sijoittelu-service/resources/koostesijoittelu/jatkuva/poista?hakuOid={hakuOid}`,
      },
      hakukohderyhmapalvelu: {
        haunAsetuksetLinkUrl: `${domain}/hakukohderyhmapalvelu/haun-asetukset?hakuOid={hakuOid}`,
      },
    },
  };
}

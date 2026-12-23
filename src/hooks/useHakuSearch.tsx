import { useMemo } from 'react';
import {
  Haku,
  HaunAlkaminen,
  Tila,
  getHakuAlkamisKaudet,
} from '../lib/kouta/kouta-types';
import { useDebounce } from '@/hooks/useDebounce';
import { parseAsString, useQueryStates } from 'nuqs';
import { usePaginationParams, useResetPages } from './usePaginationParams';
import { byProp, getSortParts } from '../components/table/table-utils';
import { getHaut } from '../lib/kouta/kouta-service';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useHakutavat } from '../lib/koodisto/useHakutavat';
import {
  DEFAULT_NUQS_OPTIONS,
  HAKU_SEARCH_PHRASE_DEBOUNCE_DELAY,
} from '@/lib/constants';
import { useTranslations } from '../lib/localization/useTranslations';
import { useUserPermissions } from './useUserPermissions';
import { TranslatedName } from '../lib/localization/localization-types';
import { toFormattedDateTimeString } from '@/lib/localization/translation-utils';
import { isBefore, isValid } from 'date-fns';

const alkamisKausiMatchesSelected = (
  haku: Haku,
  selectedAlkamisKausi?: HaunAlkaminen,
): boolean =>
  !selectedAlkamisKausi ||
  Boolean(
    haku.alkamisVuosi === selectedAlkamisKausi?.alkamisVuosi &&
    haku.alkamisKausiKoodiUri?.startsWith(
      selectedAlkamisKausi.alkamisKausiKoodiUri,
    ),
  );

const KAUSI_MAPPING = Object.freeze({
  kausi_s: {
    fi: 'Syksy',
    sv: 'Höst',
    en: 'Autumn',
  },
  kausi_k: {
    fi: 'Kevät',
    sv: 'Vår',
    en: 'Spring',
  },
});

const getKausiVuosiTranslation = (
  kausiUri: string | undefined,
  vuosi: number,
) => {
  if (kausiUri === 'kausi_s' || kausiUri === 'kausi_k') {
    const kausiName = KAUSI_MAPPING?.[kausiUri];
    return {
      fi: `${vuosi} ${kausiName.fi}`,
      sv: `${vuosi} ${kausiName.sv}`,
      en: `${vuosi} ${kausiName.en}`,
    };
  }
};

export type HakuListItem = Haku & {
  hakutapaNimi?: TranslatedName;
  alkamiskausiNimi?: TranslatedName;
};

export const useHakuSearchParams = () => {
  const [
    { searchPhrase, tila, selectedHakutapa, selectedAlkamisKausi },
    setSearchParams,
  ] = useQueryStates(
    {
      searchPhrase: parseAsString.withDefault(''),
      // Oletusarvo asetetaan URL:iin etusivun clientLoaderissa. Jos käyttäjä tyhjentää tila-kentän,
      // URL-parametriksi tulee "tila=", jolloin näytetään kaikki tilat.
      tila: parseAsString.withOptions({ clearOnDefault: false }),
      selectedHakutapa: parseAsString.withDefault(''),
      selectedAlkamisKausi: parseAsString.withDefault(''),
    },
    {
      ...DEFAULT_NUQS_OPTIONS,
      urlKeys: {
        searchPhrase: 'search',
        selectedHakutapa: 'hakutapa',
        selectedAlkamisKausi: 'alkamiskausi',
      },
    },
  );

  const defaultSort = 'nimi:asc';
  const paginationParams = usePaginationParams({ defaultSort });

  const resetPages = useResetPages();

  const setSearchParamsAndResetPages = (
    values: Parameters<typeof setSearchParams>[0],
  ) => {
    setSearchParams(values);
    resetPages();
  };

  const setSearchDebounce = useDebounce(
    (value: string) => setSearchParamsAndResetPages({ searchPhrase: value }),
    HAKU_SEARCH_PHRASE_DEBOUNCE_DELAY,
  );

  return {
    searchPhrase,
    setSearchPhrase: setSearchDebounce,
    tila,
    setTila: (value: string) => setSearchParamsAndResetPages({ tila: value }),
    selectedHakutapa,
    setSelectedHakutapa: (value: string) =>
      setSearchParamsAndResetPages({ selectedHakutapa: value }),
    selectedAlkamisKausi,
    setSelectedAlkamisKausi: (value: string) =>
      setSearchParamsAndResetPages({ selectedAlkamisKausi: value }),
    ...paginationParams,
    sort: paginationParams.sort || defaultSort,
    setSort: (value: string) => paginationParams.setSort(value || defaultSort),
  };
};

export const useHakuSearchResults = () => {
  const userPermissions = useUserPermissions();
  const alkamiskaudet = useMemo(() => getHakuAlkamisKaudet(), []);
  const { data: hakutavat } = useHakutavat();
  const { t, translateEntity, getLanguage } = useTranslations();
  const language = getLanguage();

  const { data: haut } = useSuspenseQuery({
    queryKey: ['getHaut', userPermissions],
    queryFn: () => getHaut(userPermissions),
    select: (data) =>
      data.map((haku) => {
        let vuosi: string | undefined;
        let kausiKoodi: string | undefined;
        let kausiNimi: TranslatedName | undefined;
        let alkamiskausiTimestamp: string | undefined = ''; // Taulukon järjestämistä varten

        const koulutuksenAlkamiskausi = haku.koulutuksenAlkamiskausi;

        if (koulutuksenAlkamiskausi) {
          if (
            koulutuksenAlkamiskausi.alkamiskausityyppi ===
            'alkamiskausi ja -vuosi'
          ) {
            vuosi = koulutuksenAlkamiskausi.koulutuksenAlkamisvuosi;
            kausiKoodi =
              koulutuksenAlkamiskausi.koulutuksenAlkamiskausi.koodiUri;
            alkamiskausiTimestamp = `${vuosi}${
              kausiKoodi === 'kausi_k' ? '-01-01T00:00' : '-08-01T00:00'
            }`;

            kausiNimi = getKausiVuosiTranslation(kausiKoodi, parseInt(vuosi));
          } else if (
            koulutuksenAlkamiskausi.alkamiskausityyppi ===
            'tarkka alkamisajankohta'
          ) {
            const alkamiskausiDate = new Date(
              koulutuksenAlkamiskausi.koulutuksenAlkamispaivamaara,
            );
            if (isValid(alkamiskausiDate)) {
              alkamiskausiTimestamp = toFormattedDateTimeString(
                alkamiskausiDate,
                "yyyy-MM-dd'T'HH:mm",
              );
              vuosi = alkamiskausiDate.getFullYear().toString();
              kausiKoodi = isBefore(
                alkamiskausiDate,
                new Date(`${vuosi}-08-01T00:00`),
              )
                ? 'kausi_k'
                : 'kausi_s';
              const nimi = toFormattedDateTimeString(
                alkamiskausiDate,
                'd.M.yyyy',
              );
              kausiNimi = { fi: nimi, sv: nimi, en: nimi };
            }
          } else if (
            koulutuksenAlkamiskausi.alkamiskausityyppi ===
            'henkilokohtainen suunnitelma'
          ) {
            alkamiskausiTimestamp = 'henkilokohtainen';
            kausiNimi = {
              fi: t('haku.alkamiskausi-henkilokohtainen-suunnitelma', {
                language: 'fi',
              }),
              sv: t('haku.alkamiskausi-henkilokohtainen-suunnitelma', {
                language: 'sv',
              }),
              en: t('haku.alkamiskausi-henkilokohtainen-suunnitelma', {
                language: 'en',
              }),
            };
          }
        }

        return {
          ...haku,
          hakutapaNimi: hakutavat.find(
            (hakutapa) => hakutapa.koodiUri === haku.hakutapaKoodiUri,
          )?.nimi,
          alkamisKausiKoodiUri: kausiKoodi,
          alkamiskausiTimestamp,
          alkamisVuosi: vuosi ? parseInt(vuosi) : undefined,
          alkamiskausiNimi: kausiNimi,
        };
      }),
  });

  const {
    searchPhrase,
    tila,
    selectedHakutapa,
    selectedAlkamisKausi,
    page,
    setPage,
    pageSize,
    setPageSize,
    sort,
    setSort,
  } = useHakuSearchParams();

  const results = useMemo(() => {
    const tilat = tila ? [tila] : [Tila.JULKAISTU, Tila.ARKISTOITU];

    const { orderBy, direction } = getSortParts(sort);

    const filtered = haut.filter(
      (haku: Haku) =>
        tilat.includes(haku.tila) &&
        translateEntity(haku.nimi)
          .toLowerCase()
          .includes(searchPhrase?.toLowerCase() ?? '') &&
        alkamisKausiMatchesSelected(
          haku,
          alkamiskaudet.find((k) => k.value === selectedAlkamisKausi),
        ) &&
        haku.hakutapaKoodiUri.startsWith(selectedHakutapa ?? ''),
    );

    const collator = new Intl.Collator(language);
    const byName = (a: Haku, b: Haku) =>
      collator.compare(translateEntity(a.nimi), translateEntity(b.nimi));

    if (orderBy === 'nimi') {
      return filtered.sort(
        direction === 'desc' ? (a, b) => byName(b, a) : byName,
      );
    }

    if (orderBy === 'alkamiskausiNimi') {
      return filtered.sort((a, b) => {
        const aValue = a.alkamiskausiTimestamp ?? '';
        const bValue = b.alkamiskausiTimestamp ?? '';

        switch (true) {
          case aValue === bValue:
            return byName(a, b);
          case aValue === 'henkilokohtainen' && bValue !== '':
            return 1;
          case bValue === 'henkilokohtainen' && aValue !== '':
            return -1;
          case aValue === '':
            return 1;
          case bValue === '':
            return -1;
          case aValue > bValue:
            return direction === 'asc' ? 1 : -1;
          case aValue < bValue:
            return direction === 'asc' ? -1 : 1;
          default:
            return 0;
        }
      });
    }

    if (!orderBy || !direction) {
      return filtered.sort(byName);
    }

    const byColumn = byProp<HakuListItem>(orderBy, direction, translateEntity);
    return filtered.sort((a, b) => byColumn(a, b) || byName(a, b));
  }, [
    haut,
    searchPhrase,
    tila,
    selectedAlkamisKausi,
    selectedHakutapa,
    alkamiskaudet,
    sort,
    translateEntity,
    language,
  ]);

  const pageResults = useMemo(() => {
    const start = pageSize * (page - 1);
    return results.slice(start, start + pageSize);
  }, [results, page, pageSize]);

  return {
    page,
    setPage,
    pageSize,
    setPageSize,
    pageResults,
    results,
    sort,
    setSort,
  };
};

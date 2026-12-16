import { test, expect } from '@playwright/test';
import { expectAllSpinnersHidden, getHakuNaviLinks } from './playwright-utils';

type Tab = {
  title: string;
  route: string;
};

const TABS_TO_TEST: Array<Tab> = [
  {
    title: 'Hakukohteittain',
    route: 'hakukohde',
  },
  {
    title: 'Henkilöittäin',
    route: 'henkilo',
  },
  {
    title: 'Valintaryhmittäin',
    route: 'valintaryhma',
  },
  {
    title: 'Yhteisvalinnan hallinta',
    route: 'yhteisvalinnan-hallinta',
  },
] as const;

for (const tab of TABS_TO_TEST) {
  test(`Navigoi välilehdelle ${tab.title}`, async ({ page }) => {
    await page.goto(
      '/valintojen-toteuttaminen/haku/1.2.246.562.29.00000000000000045102',
    );

    await getHakuNaviLinks(page).filter({ hasText: tab.title }).click();
    await page.waitForURL(
      (url) =>
        url.pathname ===
        `/valintojen-toteuttaminen/haku/1.2.246.562.29.00000000000000045102/${tab.route}`,
    );
    await expect(page.getByAltText('virhe')).toBeHidden();
  });
}

test('Ei näytä valintaryhmittäin valintaa jos haulla ei ole valintaryhmiä', async ({
  page,
}) => {
  await page.route(
    '**/valintaperusteet-service/resources/valintaryhma/onko-haulla-valintaryhmia/1.2.246.562.29.00000000000000045102',
    async (route) => {
      await route.abort();
    },
  );

  await page.goto(
    '/valintojen-toteuttaminen/haku/1.2.246.562.29.00000000000000045102',
  );
  await expectAllSpinnersHidden(page);
  await expect(
    page.getByRole('link', { name: 'Valintaryhmittäin' }),
  ).toBeHidden();
});

for (const permission of ['READ', 'READ_UPDATE', 'CRUD']) {
  test(`Näyttää haun välilehdet pelkällä hakukohderyhmän ${permission}-oikeudella`, async ({
    page,
  }) => {
    const ryhma = '1.2.246.562.28.123';
    await page.route(
      '**/kayttooikeus-service/henkilo/current/omattiedot',
      (route) =>
        route.fulfill({
          json: {
            organisaatiot: [
              {
                organisaatioOid: ryhma,
                kayttooikeudet: [
                  { palvelu: 'VALINTOJENTOTEUTTAMINEN', oikeus: permission },
                ],
              },
            ],
          },
        }),
    );
    await page.route('**/kouta-internal/hakukohde/search?**', async (route) => {
      const url = new URL(route.request().url());
      const response = await route.fetch();
      const hakukohteet = await response.json();
      await route.fulfill({
        json: url.searchParams.getAll('hakukohderyhmat').includes(ryhma)
          ? hakukohteet
          : [],
      });
    });
    await page.route('**/kouta-internal/haku/search?**', async (route) => {
      const url = new URL(route.request().url());
      expect(url.searchParams.getAll('hakukohderyhmat')).toEqual([ryhma]);
      expect(url.searchParams.has('tarjoaja')).toBe(false);
      const response = await route.fetch();
      const haut = await response.json();
      await route.fulfill({
        json: haut.filter(
          (haku: { oid: string }) =>
            haku.oid === '1.2.246.562.29.00000000000000045102',
        ),
      });
    });
    await page.goto('/valintojen-toteuttaminen/?tila=julkaistu');
    await page
      .locator('a[href$="/haku/1.2.246.562.29.00000000000000045102"]')
      .click();

    const links = getHakuNaviLinks(page);
    await expect(links.filter({ hasText: 'Hakukohteittain' })).toBeVisible();
    await expect(links.filter({ hasText: 'Henkilöittäin' })).toBeVisible();
    await expect(links.filter({ hasText: 'Valintaryhmittäin' })).toBeHidden();
    await expect(
      links.filter({ hasText: 'Yhteisvalinnan hallinta' }),
    ).toBeHidden();
    await expect(page.getByAltText('virhe')).toBeHidden();
  });
}

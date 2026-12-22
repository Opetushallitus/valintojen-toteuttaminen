import { test, expect, Page, Locator } from '@playwright/test';
import {
  expectAllSpinnersHidden,
  expectPageAccessibilityOk,
  expectPageSizeSelectorValue,
  expectUrlParamToEqual,
  getHakukohdeNaviLinks,
  selectOption,
} from './playwright-utils';

async function selectHakutapa(page: Page, option: string) {
  await selectOption({
    page,
    name: 'Hakutapa',
    option,
  });
}

async function selectKausi(page: Page, option: string) {
  await selectOption({
    page,
    name: 'Koulutuksen alkamiskausi',
    option,
  });
}

async function selectTila(page: Page, option: string) {
  await selectOption({
    page,
    name: 'Tila',
    option,
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Hakusivun saavutettavuus', async ({ page }) => {
  await expectAllSpinnersHidden(page);
  await expect(page).toHaveTitle(/Valintojen Toteuttaminen/);
  await expectPageAccessibilityOk(page);
});

test('Sivukoon oletusarvo on 50', async ({ page }) => {
  await expectAllSpinnersHidden(page);
  await expectPageSizeSelectorValue(page, '50');
});

const getTableRows = (loc: Page | Locator) => loc.locator('tbody tr');

test('Suodattaa tilalla julkaistu', async ({ page }) => {
  await selectTila(page, 'Julkaistu');
  const tableRows = getTableRows(page);
  await expect(tableRows).toHaveCount(3);
  const hakuInput = page.getByRole('textbox', { name: 'Hae hakuja' });
  await hakuInput.fill('Luk');
  await expect(tableRows).toHaveCount(1);
  await expect(tableRows).toContainText('Hausjärven lukio jatkuva haku');
});

test('Asettaa tilasuodattimen vaihtoehtoon julkaistu oletuksena', async ({
  page,
}) => {
  await expectUrlParamToEqual(page, 'tila', 'julkaistu');
  await expect(page.getByRole('combobox', { name: 'Tila' })).toContainText(
    'Julkaistu',
  );
});

test('Suodattaa tilalla arkistoitu', async ({ page }) => {
  const tableRows = getTableRows(page);
  await selectTila(page, 'Arkistoitu');

  await expect(tableRows).toHaveCount(4);
  const hakuInput = page.getByRole('textbox', { name: 'Hae hakuja' });
  await hakuInput.fill('hak');
  await expect(tableRows).toHaveCount(4);
  await hakuInput.fill('Leppä');
  await expect(tableRows).toHaveCount(1);
  await expect(tableRows).toContainText('Leppävirran lukio - Jatkuva haku');
  await expectUrlParamToEqual(page, 'search', 'Leppä');
});

test('Suodattaa hakutavalla', async ({ page }) => {
  const tableRows = getTableRows(page);
  await selectHakutapa(page, 'Erillishaku');
  await expect(tableRows).toHaveCount(1);
  await expectUrlParamToEqual(page, 'hakutapa', 'hakutapa_02');
  await selectHakutapa(page, 'Jatkuva haku');
  await expect(tableRows).toHaveCount(2);
  await expectUrlParamToEqual(page, 'hakutapa', 'hakutapa_03');
});

test('Suodattaa alkamiskaudella', async ({ page }) => {
  const tableRows = getTableRows(page);
  await selectKausi(page, '2024 syksy');
  await expect(tableRows).toHaveCount(2);
  await selectKausi(page, '2020 syksy');
  await expect(tableRows).toHaveCount(0);
  await expectUrlParamToEqual(page, 'alkamiskausi', '2020_syksy');
});

test('Suodattaa hakutavalla ja alkamiskaudella', async ({ page }) => {
  const tableRows = getTableRows(page);
  await selectHakutapa(page, 'Jatkuva haku');
  await expect(tableRows).toHaveCount(2);
  await selectKausi(page, '2023 syksy');
  await expect(tableRows).toHaveCount(1);
});

test('Järjestää hakutaulukon nimen perusteella', async ({ page }) => {
  await selectTila(page, 'Arkistoitu');

  const nimiHeader = page.getByRole('columnheader', { name: 'Nimi' });
  const nimet = getTableRows(page).getByRole('link');
  const aakkosjarjestys = [
    'Leppävirran lukio - Jatkuva haku',
    'Perusopetuksen jälkeisen koulutuksen yhteishaku 2023',
    'Työväen Akatemian perusoppijakso jatkuva haku',
    'Varsinais-Suomen Kansanopiston vapaan sivistystyön linjojen haku',
  ];

  await expect(nimiHeader).toHaveAttribute('aria-sort', 'ascending');
  await expect(nimet).toHaveText(aakkosjarjestys);

  await nimiHeader.getByRole('button').click();

  await expect(nimiHeader).toHaveAttribute('aria-sort', 'descending');
  await expectUrlParamToEqual(page, 'sort', 'nimi:desc');
  await expect(nimet).toHaveText([...aakkosjarjestys].reverse());
});

test('Navigoi hakusivulle', async ({ page }) => {
  await page.locator('tbody tr:last-child td:first-child a').click();
  await expect(page).toHaveURL(
    '/valintojen-toteuttaminen/haku/1.2.246.562.29.00000000000000045102/hakukohde',
  );
  await expect(page.locator('h1')).toHaveText(
    '> Tampere University Separate Admission/ Finnish MAOL Competition Route 2024',
  );
  await expect(getHakukohdeNaviLinks(page)).toHaveCount(3);
});

test('Navigoi hakusivulle missä ei ole hakukohteita', async ({ page }) => {
  await page.locator('tbody tr:first-child td:first-child a').click();
  await expect(page).toHaveURL(
    '/valintojen-toteuttaminen/haku/1.2.246.562.29.00000000000000046872/hakukohde',
  );
  await expect(page.locator('h1')).toHaveText(
    '> Hausjärven lukio jatkuva haku',
  );
  await expect(getHakukohdeNaviLinks(page)).toHaveCount(0);
});

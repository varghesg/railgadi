import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addDays, toDisplayDate, todayInKolkata } from '@railgadi/shared';
import type { Train } from '@railgadi/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchPage } from '../../client/src/features/page/SearchPage';

const date = addDays(todayInKolkata(), 5);
const searchUrl = `?from=NDLS&to=BCT&date=${date}`;

const trains: Train[] = [
  {
    number: '22222',
    name: 'Morning Express',
    type: 'EXPRESS',
    from: { code: 'NDLS', departureTime: '06:30' },
    to: { code: 'BCT', arrivalTime: '22:10', dayOffset: 0 },
    durationMinutes: 940,
    runsOn: ['MON', 'WED', 'FRI'],
  },
  {
    number: '12951',
    name: 'Mumbai Rajdhani',
    type: 'RAJDHANI',
    from: { code: 'NDLS', departureTime: '16:55' },
    to: { code: 'BCT', arrivalTime: '08:35', dayOffset: 1 },
    durationMinutes: 940,
    runsOn: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
  },
  {
    number: '12009',
    name: 'Evening Shatabdi',
    type: 'SHATABDI',
    from: { code: 'NDLS', departureTime: '20:10' },
    to: { code: 'BCT', arrivalTime: '23:55', dayOffset: 0 },
    durationMinutes: 225,
    runsOn: ['SAT'],
  },
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

function openWithSearch(): void {
  window.history.replaceState(null, '', `/${searchUrl}`);
}

describe('SearchPage form', () => {
  it('shows the three fields with today as the default date', () => {
    render(<SearchPage />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Trains between stations' }),
    ).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'From station' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'To station' })).toBeVisible();
    expect(screen.getByLabelText('Journey date')).toHaveValue(toDisplayDate(todayInKolkata()));
    expect(screen.getByRole('button', { name: 'Swap From and To stations' })).toBeVisible();
  });

  it('does not search, and moves focus to an error summary, when stations are missing', async () => {
    const user = userEvent.setup();
    render(<SearchPage />);

    await user.click(screen.getByRole('button', { name: 'Search trains' }));

    const summary = screen.getByRole('group', { name: 'Check the search details' });
    expect(summary).toHaveFocus();
    expect(
      within(summary).getByRole('link', { name: 'From station: Select a station from the list' }),
    ).toBeVisible();
    expect(
      within(summary).getByRole('link', { name: 'To station: Select a station from the list' }),
    ).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('moves focus to the field when an error link is chosen', async () => {
    const user = userEvent.setup();
    render(<SearchPage />);
    await user.click(screen.getByRole('button', { name: 'Search trains' }));

    await user.click(screen.getByRole('link', { name: /^To station:/ }));

    expect(screen.getByRole('combobox', { name: 'To station' })).toHaveFocus();
  });

  it('flags an unreadable date', async () => {
    const user = userEvent.setup();
    render(<SearchPage />);
    const dateInput = screen.getByLabelText('Journey date');
    await user.clear(dateInput);
    await user.type(dateInput, '31/02/2030');
    await user.click(screen.getByRole('button', { name: 'Search trains' }));

    expect(
      screen.getByRole('link', { name: 'Journey date: Enter a date as dd/mm/yyyy' }),
    ).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lets the user choose stations from the list and search', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ trains })));
    const user = userEvent.setup();
    render(<SearchPage />);

    await user.click(screen.getByRole('combobox', { name: 'From station' }));
    await user.type(screen.getByRole('combobox', { name: 'From station' }), 'new del');
    await user.click(await screen.findByRole('option', { name: /New Delhi \(NDLS\)/ }));

    await user.click(screen.getByRole('combobox', { name: 'To station' }));
    await user.type(screen.getByRole('combobox', { name: 'To station' }), 'bct');
    await user.click(await screen.findByRole('option', { name: /\(BCT\)/ }));

    await user.click(screen.getByRole('button', { name: 'Search trains' }));

    await screen.findByText('3 trains found', { selector: 'p' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requested = new URL(String(fetchMock.mock.calls[0]?.[0]), 'http://localhost');
    expect(requested.pathname).toBe('/api/trains');
    expect(requested.searchParams.get('from')).toBe('NDLS');
    expect(requested.searchParams.get('to')).toBe('BCT');
    expect(window.location.search).toContain('from=NDLS');
  });

  it('swaps the stations, keeps the date and announces it', async () => {
    openWithSearch();
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ trains })));
    const user = userEvent.setup();
    render(<SearchPage />);
    await screen.findByText('3 trains found', { selector: 'p' });

    await user.click(screen.getByRole('button', { name: 'Swap From and To stations' }));

    expect(screen.getByRole('combobox', { name: 'From station' })).toHaveValue(
      'Mumbai Central (BCT)',
    );
    expect(screen.getByRole('combobox', { name: 'To station' })).toHaveValue('New Delhi (NDLS)');
    expect(screen.getByLabelText('Journey date')).toHaveValue(toDisplayDate(date));
    expect(
      screen.getByText('Stations swapped. From Mumbai Central (BCT). To New Delhi (NDLS).'),
    ).toBeInTheDocument();
  });
});

describe('SearchPage results', () => {
  it('runs the search from the URL and shows each train', async () => {
    openWithSearch();
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ trains })));
    render(<SearchPage />);

    const heading = await screen.findByRole('heading', {
      level: 2,
      name: `Trains from New Delhi (NDLS) to Mumbai Central (BCT) on ${toDisplayDate(date)}`,
    });
    expect(heading).toBeVisible();

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    const rajdhani = items[1] as HTMLElement;
    expect(within(rajdhani).getByText('12951 Mumbai Rajdhani')).toBeVisible();
    expect(within(rajdhani).getByText('Rajdhani')).toBeVisible();
    expect(within(rajdhani).getByText('16:55')).toBeVisible();
    expect(within(rajdhani).getByText('+1 day')).toBeVisible();
    expect(within(rajdhani).getByText('15h 40m')).toBeVisible();
    expect(within(rajdhani).getByText('Daily')).toBeVisible();
    expect(within(items[0] as HTMLElement).getByText('Mon, Wed, Fri')).toBeVisible();
    expect(within(items[2] as HTMLElement).queryByText(/^\+\d/)).toBeNull();
  });

  it('shows a loading state while the search is running', async () => {
    openWithSearch();
    fetchMock.mockReturnValue(new Promise<Response>(() => {}));
    render(<SearchPage />);

    expect(await screen.findByRole('button', { name: 'Searching' })).toBeDisabled();
    expect(
      screen.getAllByRole('status').some((node) => node.textContent === 'Searching for trains'),
    ).toBe(true);
  });

  it('shows an empty state when no trains are found', async () => {
    openWithSearch();
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ trains: [] })));
    render(<SearchPage />);

    expect(await screen.findByRole('heading', { level: 3, name: 'No trains found' })).toBeVisible();
    expect(screen.getByText('Try different stations or another date.')).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Departure time' })).toBeNull();
  });

  it('shows a generic error and retries', async () => {
    openWithSearch();
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ error: { code: 'UPSTREAM_ERROR', message: 'secret provider detail' } }, 502),
      )
      .mockResolvedValueOnce(jsonResponse({ trains }));
    const user = userEvent.setup();
    render(<SearchPage />);

    expect((await screen.findAllByText('Could not load trains')).length).toBeGreaterThan(0);
    expect(screen.queryByText(/secret provider detail/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    await screen.findByText('3 trains found', { selector: 'p' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('treats a response of the wrong shape as an error', async () => {
    openWithSearch();
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ trains: [{ number: 5 }] })));
    render(<SearchPage />);

    expect((await screen.findAllByText('Could not load trains')).length).toBeGreaterThan(0);
  });

  it('does not search for a URL with invalid parameters and flags them', async () => {
    window.history.replaceState(null, '', '/?from=NDLS&to=NOPE&date=2020-01-01');
    render(<SearchPage />);

    expect(
      await screen.findByRole('link', { name: 'To station: Select a station from the list' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: /^Journey date:/ })).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'From station' })).toHaveValue('New Delhi (NDLS)');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('SearchPage filters', () => {
  async function renderWithResults(): Promise<ReturnType<typeof userEvent.setup>> {
    openWithSearch();
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ trains })));
    const user = userEvent.setup();
    render(<SearchPage />);
    await screen.findByText('3 trains found', { selector: 'p' });
    return user;
  }

  it('offers the four time bands and only the train types in the results', async () => {
    await renderWithResults();

    const bands = screen.getByRole('group', { name: 'Departure time' });
    expect(within(bands).getAllByRole('checkbox')).toHaveLength(4);
    const types = screen.getByRole('group', { name: 'Train type' });
    expect(
      within(types)
        .getAllByRole('checkbox')
        .map((box) => box.getAttribute('id')),
    ).toEqual(['filter-type-RAJDHANI', 'filter-type-SHATABDI', 'filter-type-EXPRESS']);
  });

  it('narrows the list by time band and announces the count', async () => {
    const user = await renderWithResults();

    await user.click(screen.getByRole('checkbox', { name: '18:00 or later' }));

    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Evening Shatabdi', { exact: false })).toBeVisible();
    expect(screen.getAllByText('1 of 3 trains shown').length).toBeGreaterThan(0);
  });

  it('needs both a band and a type to match when both are chosen', async () => {
    const user = await renderWithResults();

    await user.click(screen.getByRole('checkbox', { name: '18:00 or later' }));
    await user.click(screen.getByRole('checkbox', { name: 'Express' }));

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(
      screen.getByRole('heading', { level: 3, name: 'No trains match the filters' }),
    ).toBeVisible();
  });

  it('clears the filters from the no-match state', async () => {
    const user = await renderWithResults();
    await user.click(screen.getByRole('checkbox', { name: '18:00 or later' }));
    await user.click(screen.getByRole('checkbox', { name: 'Express' }));

    const noMatch = screen.getByRole('heading', { level: 3, name: 'No trains match the filters' });
    await user.click(
      within(noMatch.parentElement as HTMLElement).getByRole('button', {
        name: 'Clear filters',
      }),
    );

    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('checkbox', { name: 'Express' })).not.toBeChecked();
  });

  it('resets the filters when a new search is submitted', async () => {
    const user = await renderWithResults();
    await user.click(screen.getByRole('checkbox', { name: 'Express' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Search trains' }));

    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(3));
    expect(screen.getByRole('checkbox', { name: 'Express' })).not.toBeChecked();
  });
});

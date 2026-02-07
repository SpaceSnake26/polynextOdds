import { getOdds, COMMON_SPORT_KEYS, isSoccer } from './oddsApi';

// Add some major soccer leagues to the scan list
const EXTRA_SOCCER_LEAGUES = [
    'soccer_epl',
    'soccer_uefa_champs_league',
    'soccer_usa_mls',
    'soccer_spain_la_liga',
    'soccer_germany_bundesliga',
    'soccer_italy_serie_a',
    'soccer_france_ligue_one'
];

const ALL_SCAN_KEYS = [...COMMON_SPORT_KEYS, ...EXTRA_SOCCER_LEAGUES];

export const scanEvents = async (filters = {}) => {
    const { timeRangeHours = 24, minOdds = 1.0, maxOdds = 100.0 } = filters;

    const promises = ALL_SCAN_KEYS.map(key => getOdds(key, 'us', 'h2h'));

    // We use allSettled to avoid failing everything if one sport fails
    const results = await Promise.allSettled(promises);

    let allEvents = [];

    results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
            allEvents = [...allEvents, ...result.value];
        } else {
            console.warn(`Failed to fetch odds for ${ALL_SCAN_KEYS[index]}:`, result.reason);
        }
    });

    // Filter events
    const now = new Date();
    const futureTime = new Date(now.getTime() + timeRangeHours * 60 * 60 * 1000);

    const filteredEvents = allEvents.filter(event => {
        const eventDate = new Date(event.commence_time);

        // Time filter
        if (eventDate < now || eventDate > futureTime) return false;

        // Odds filter
        // We need to check if ANY bookmaker has odds within range
        const hasValidOdds = event.bookmakers.some(bookmaker => {
            return bookmaker.markets.some(market => {
                if (market.key !== 'h2h') return false;
                return market.outcomes.some(outcome => {
                    return outcome.price >= minOdds && outcome.price <= maxOdds;
                });
            });
        });

        return hasValidOdds;
    });

    return filteredEvents;
};

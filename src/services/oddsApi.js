import axios from 'axios';

const API_KEY = import.meta.env.VITE_ODDS_API_KEY;
const BASE_URL = 'https://api.the-odds-api.com/v4/sports';

const apiClient = axios.create({
    baseURL: BASE_URL,
    params: {
        apiKey: API_KEY
    }
});

export const getSports = async () => {
    try {
        const response = await apiClient.get('/', {
            params: {
                all: true // To get all active sports
            }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching sports:', error);
        throw error;
    }
};

export const getOdds = async (sportKey, region = 'us,uk,eu', markets = 'h2h') => {
    try {
        const response = await apiClient.get(`/${sportKey}/odds`, {
            params: {
                regions: region,
                markets: markets,
                oddsFormat: 'decimal'
            }
        });
        return response.data;
    } catch (error) {
        console.error(`Error fetching odds for ${sportKey}:`, error);
        throw error;
    }
};

// Common sport keys for NBA, NFL, NHL. Soccer has many leagues so we might need to filter dynamically.
export const COMMON_SPORT_KEYS = [
    'basketball_nba',
    'americanfootball_nfl',
    'icehockey_nhl'
];

export const isSoccer = (sportKey) => {
    return sportKey.toLowerCase().includes('soccer');
};

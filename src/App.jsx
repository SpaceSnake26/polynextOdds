import { useState } from 'react';
import { scanEvents } from './services/scanner';
import './App.css';

function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState(24);
  const [minOdds, setMinOdds] = useState('');
  const [maxOdds, setMaxOdds] = useState('');

  // Helper to extract team nickname for better Polymarket searching
  const getTeamNickname = (fullName, sportKey) => {
    if (!fullName) return '';

    // For US sports (NBA, NFL, NHL, MLB), usually the last word is the nickname
    // Exception: "Portland Trail Blazers" -> "Blazers" (works), "Inter Miami" -> "Miami" (Soccer logic needed?)
    // User specifically asked for NBA/NFL behavior: "Chicago Bulls" -> "Bulls"

    const isUSSport = [
      'basketball_nba',
      'americanfootball_nfl',
      'icehockey_nhl',
      'baseball_mlb'
    ].some(key => sportKey.startsWith(key));

    if (isUSSport) {
      const parts = fullName.trim().split(' ');
      return parts[parts.length - 1];
    }

    // For other sports (like soccer), full name often works better or logic is too complex to guess
    return fullName;
  };

  const handleScan = async () => {
    setLoading(true);
    setError(null);
    try {
      const filters = {
        timeRangeHours: parseFloat(timeRange),
      };

      // Only add odds filters if they are set
      if (minOdds) filters.minOdds = parseFloat(minOdds);
      if (maxOdds) filters.maxOdds = parseFloat(maxOdds);

      const results = await scanEvents(filters);
      setEvents(results);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch events. Check your API key and network connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <header>
        <h1>Sports Event Scanner</h1>
        <p className="subtitle">Scan for betting opportunities across major sports</p>
      </header>

      <div className="filters">
        <div className="filter-group">
          <label>Time Range (Hours)</label>
          <input
            type="number"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            min="0.5"
            step="0.5"
          />
        </div>
        <div className="filter-group">
          <label>Min Odds</label>
          <input
            type="number"
            value={minOdds}
            step="0.01"
            placeholder="e.g. 1.5"
            onChange={(e) => setMinOdds(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label>Max Odds</label>
          <input
            type="number"
            value={maxOdds}
            step="0.01"
            placeholder="e.g. 3.0"
            onChange={(e) => setMaxOdds(e.target.value)}
          />
        </div>
        <button onClick={handleScan} disabled={loading} className="scan-btn">
          {loading ? 'Scanning...' : 'Scan Now'}
        </button>
      </div>

      <div className="event-list">
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {events.length === 0 && !loading && !error && (
          <div className="empty-state">
            <p>No events found for the next {timeRange} hours.</p>
            <p>Try increasing the time range or removing odds filters.</p>
            <small>Scanning regions: US, UK, EU</small>
          </div>
        )}

        {loading && <div className="loading">Loading events...</div>}

        {events.map((event) => (
          <div key={event.id} className="event-card">
            <div className="event-header">
              <span className="sport-tag">{event.sport_title}</span>
              <span className="event-time">{new Date(event.commence_time).toLocaleString()}</span>
            </div>
            <div className="teams">
              <div className="team home">{event.home_team}</div>
              <div className="vs">vs</div>
              <div className="team away">{event.away_team}</div>
            </div>

            <div className="odds-section">
              {event.bookmakers.slice(0, 3).map(bookmaker => (
                <div key={bookmaker.key} className="bookmaker">
                  <span className="bookmaker-name">{bookmaker.title}</span>
                  <div className="outcomes">
                    {bookmaker.markets[0]?.outcomes.map(outcome => (
                      <span key={outcome.name} className="outcome">
                        {outcome.name}: <strong>{outcome.price}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <a
              href={`https://polymarket.com/search?q=${encodeURIComponent(
                getTeamNickname(event.home_team, event.sport_key) + ' ' +
                getTeamNickname(event.away_team, event.sport_key)
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="polymarket-link"
            >
              Search on Polymarket ↗
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;

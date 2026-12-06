import { formatDate, formatTime } from '../utils/format';
import './PropertyDetail.css';

// all_data is stored as a JSON *string*, so reading .OpenHouseRemarks straight off the
// row gives undefined. That is why remarks never showed up. The string has to be parsed
// first. This is done here, not in the API, so the backend can return rows as stored.
export function getOpenHouseRemarks(allData) {
  try {
    let data = allData;
    if (typeof data === 'string') data = JSON.parse(data);
    // Some rows are double-encoded (a JSON string that contains JSON), which needs a
    // second parse.
    if (typeof data === 'string') data = JSON.parse(data);
    return data && typeof data.OpenHouseRemarks === 'string'
      ? data.OpenHouseRemarks.trim()
      : '';
  } catch {
    // null or invalid JSON just means "no remarks", never an error for the page.
    return '';
  }
}

export default function OpenHouses({ openHouses }) {
  // Guard against a failed or unexpected response so .map can't throw.
  const list = Array.isArray(openHouses) ? openHouses : [];

  return (
    <section className="detail-section">
      <h2>Open Houses</h2>
      {list.length === 0 ? (
        <p>No open houses scheduled</p>
      ) : (
        <ul className="open-houses">
          {list.map((oh, i) => {
            const remarks = getOpenHouseRemarks(oh.all_data);
            const start = formatTime(oh.OH_StartTime);
            const end = formatTime(oh.OH_EndTime);
            return (
              // The same listing can have several events, so the index keeps keys unique.
              <li key={`${oh.OpenHouseDate}-${oh.OH_StartTime}-${i}`}>
                <strong>{formatDate(oh.OpenHouseDate)}</strong>
                {start && (
                  <span>
                    {' '}
                    {start}
                    {end ? ` – ${end}` : ''}
                  </span>
                )}
                {remarks && <p>{remarks}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
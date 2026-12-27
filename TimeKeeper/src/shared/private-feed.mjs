// Device-local credentials never enter a profile, URL, backup or cache.
export const FEED_TOKEN_KEY = 'timekeeperCodexIntegrationToken';
export const HISTORY_PATH = 'assets/timekeeper-codex-usage-history.json';
export const STRAVA_PATH = 'assets/strava.json';
export async function fetchFeed(path, integration, localURL) {
  if (![HISTORY_PATH, STRAVA_PATH].includes(path))
    throw new Error('Unknown feed.');
  const token = localStorage.getItem(FEED_TOKEN_KEY)?.trim();
  const options = {
    cache: /** @type {RequestCache} */ ('no-store'),
    credentials: /** @type {RequestCredentials} */ ('omit'),
    redirect: /** @type {RequestRedirect} */ ('error')
  };
  if (
    !token &&
    ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
  ) {
    return fetch(localURL || path, options);
  }
  if (!token)
    throw new Error('Connect GitHub in Backup / Sync on this device.');
  const repository = integration?.repository || 'Henrik-KM/TimeKeeper';
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository))
    throw new Error('Invalid feed repository.');
  const branch = encodeURIComponent(integration?.branch || 'main');
  const response = await fetch(
    'https://api.github.com/repos/' +
      repository +
      '/contents/' +
      path +
      '?ref=' +
      branch,
    {
      ...options,
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github.raw+json'
      }
    }
  );
  if (!response.ok)
    throw new Error(
      'Check private feed access on this device (' + response.status + ').'
    );
  return response;
}

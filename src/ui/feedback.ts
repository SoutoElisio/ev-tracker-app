/** The owner's anonymous beta feedback form (Google Forms). Game and Build are short-answer fields. */
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScTcycSMqKmSg5qHyOcF66dSyJ2k8DfjCHGeqOe3dAyKf5hfw/viewform';
const GAME_FIELD = 'entry.460764683';
const BUILD_FIELD = 'entry.2130803649';

/** Link to the form with the current game and build already filled in. */
export function feedbackUrl(game: string, build: string): string {
  const q = new URLSearchParams({ usp: 'pp_url', [GAME_FIELD]: game, [BUILD_FIELD]: build });
  return `${FORM}?${q}`;
}

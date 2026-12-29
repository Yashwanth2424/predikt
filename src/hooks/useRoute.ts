import { useSyncExternalStore } from 'react';
import { cleanCode, isCode } from '../game/protocol';
import { fade } from '../utils/fade';

type Route =
  | { page: 'home' }
  | { page: 'helper' }
  | { page: 'friends' }
  | { page: 'computer'; view?: 'game' | 'lesson' }
  | { page: 'room'; code: string };

function parse(hash: string): Route {
  const [page, value = ''] = hash.replace(/^#\/?/, '').split('/');
  if (page === 'helper' || page === 'friends') return { page };
  if (page === 'computer') {
    return { page, view: value === 'game' || value === 'lesson' ? value : undefined };
  }
  const code = cleanCode(value);
  if (page === 'room') return isCode(code) ? { page, code } : { page: 'friends' };
  return { page: 'home' };
}

const hashOf = (route: Route) => {
  if (route.page === 'home') return '#/';
  if (route.page === 'computer') {
    return route.view ? `#/computer/${route.view}` : '#/computer';
  }
  return route.page === 'room' ? `#/room/${route.code}` : `#/${route.page}`;
};

export const goTo = (route: Route) => {
  window.location.hash = hashOf(route);
};

export const linkTo = (route: Route) =>
  window.location.origin + window.location.pathname + hashOf(route);

function subscribe(onChange: () => void) {
  const changePage = () => fade(onChange);
  window.addEventListener('hashchange', changePage);
  return () => window.removeEventListener('hashchange', changePage);
}

export function useRoute() {
  return parse(useSyncExternalStore(subscribe, () => window.location.hash));
}

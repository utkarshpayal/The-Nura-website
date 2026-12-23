import { useParams } from 'react-router-dom';
import usePageSeo from '../hooks/usePageSeo';
import TogetherHome from '../together/ui/Home';
import TogetherRoom from '../together/ui/Room';
import '../together/together.css';

/**
 * /together and /together/:code: Nura Together, the couples party game.
 * Client-only (live sockets, localStorage); scripts/prerender.mjs writes it
 * a plain shell.
 */
export default function Together() {
  const { code } = useParams();
  usePageSeo('/together');
  return code ? <TogetherRoom /> : <TogetherHome />;
}

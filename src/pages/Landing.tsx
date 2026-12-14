import { useBoard } from '../board/store';
import Home from './Home';
import Setup from './Setup';

export default function Landing() {
  const { mode, personal } = useBoard();
  return personal || mode === 'demo' ? <Home /> : <Setup />;
}

import './styles/schriften.css';
import './styles/basis.css';
import './generatoren';
import { starteApp } from './ui/app';
import { initPwa } from './ui/pwa';
import { initThema } from './ui/thema';

initThema();
starteApp(document.getElementById('app')!);
initPwa();

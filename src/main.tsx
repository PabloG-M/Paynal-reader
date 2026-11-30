import { render } from 'preact';
import { App } from './ui/App.tsx';
import './style.css';

const root = document.getElementById('app');
if (!root) {
  throw new Error('No se encontró el elemento #app');
}

render(<App />, root);

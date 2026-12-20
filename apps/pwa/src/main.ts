import { scaffoldLabel } from './scaffold';

const heading = document.querySelector('h1');
if (heading) {
  heading.textContent = scaffoldLabel;
}

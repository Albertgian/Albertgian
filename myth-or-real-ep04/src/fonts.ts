import '@fontsource/poppins/800.css';
import '@fontsource/poppins/900.css';
import '@fontsource/poppins/600.css';
import {continueRender, delayRender} from 'remotion';
const h = delayRender('fonts');
Promise.all(['800', '900', '600'].map(w => document.fonts.load(`${w} 40px Poppins`))).then(() => continueRender(h));
export const FONT = 'Poppins, sans-serif';

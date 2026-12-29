/* eslint-disable react-refresh/only-export-components -- build-time entry, never hot reloaded */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App.jsx';

export { headHtml, allPaths, metaFor } from './seo/meta';
export { SITE_URL, studio } from './data/site';

export const render = (url) =>
  renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  );

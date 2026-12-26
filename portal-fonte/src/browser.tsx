import { createRoot, hydrateRoot } from 'react-dom/client'
import Portal from './portal'
import { emptyProfile } from './profile'

const root = document.getElementById('portal')!
const path = (root.dataset.route || '').split('/').filter(Boolean)
const search = new URLSearchParams(location.search)
const custom = path[0] === 'noticia' && !path[1]
if (custom) path.push(search.get('id') || '')
const query = path[0] === 'busca' ? search.get('q') || '' : ''
const page = (
  <Portal
    path={path}
    query={query}
    initial={{ mode: 'device', profile: emptyProfile(), now: Date.now() }}
  />
)
if (query || custom) createRoot(root).render(page)
else hydrateRoot(root, page)

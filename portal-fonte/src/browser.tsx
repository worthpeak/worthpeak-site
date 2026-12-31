import { Component, type ReactNode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import Portal from './portal'
import { emptyProfile } from './profile'

class Boundary extends Component<{children:ReactNode},{err:boolean}>{
  state={err:false}
  static getDerivedStateFromError(){return{err:true}}
  componentDidCatch(){}
  render(){return this.state.err?<main style={{padding:24,fontFamily:'sans-serif'}}><h1>WorthPeak</h1><p>Algo falhou ao carregar. <a href="/">Recarregar a capa</a></p></main>:this.props.children}
}
const root = document.getElementById('portal')!
const path = (root.dataset.route || '').split('/').filter(Boolean)
const search = new URLSearchParams(location.search)
const custom = path[0] === 'noticia' && !path[1]
if (custom) path.push(search.get('id') || '')
const query = path[0] === 'busca' ? search.get('q') || '' : ''
const page = (
  <Boundary><Portal
    path={path}
    query={query}
    initial={{ permalink:root.dataset.permalink?JSON.parse(root.dataset.permalink):undefined,mode: 'device', profile: emptyProfile(), now: Number(root.dataset.built) || Date.now() }}
  /></Boundary>
)
if (query || custom) createRoot(root).render(page)
else hydrateRoot(root, page)

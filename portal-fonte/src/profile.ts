import type { Post, News } from './news'
export type Holding = { qty: number; cost: number }
export type Profile = {
  saved: Record<string, boolean>
  positions: Record<string, Holding>
  posts: Record<string, Post>
}
export const emptyProfile = (): Profile => ({ saved: {}, positions: {}, posts: {} })
export type Kind = keyof Profile
export type Change = { kind:'restore'; value: Profile['positions'] } | { kind: Kind; key: string; value: boolean | Holding | Post | null }
export function toSlug(t: string) {
  return t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 78)
}
export function feed(items: News[], profile: Profile, now: number) {
  const live = Object.values(profile.posts).filter(
    (a) => a.status === 'publicada' && Date.parse(a.date) <= now,
  )
  return [...live, ...items.filter(item=>Date.parse(item.date)<=now)].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}
const formats=[new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'}),new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'})]
export const strDate=(date:string,time=false)=>formats[time?1:0].format(new Date(date))

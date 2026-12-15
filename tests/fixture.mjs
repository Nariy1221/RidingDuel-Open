// Deterministic opening for the two-seat protocol regression only.
import {registerHooks} from 'node:module'
registerHooks({load(url,context,next){
 const module=next(url,context)
 if(url.endsWith('/engine/decks.mjs')){
  module.source=module.source.toString().replace('export function deck(seat,fixed){','export function deck(seat,fixed){fixed=true;')
 }
 return module
}})

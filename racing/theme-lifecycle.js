export function createThemeLifecycle(factories,warmTrack){
 const loadedThemes=new Map()
 function activateTheme(theme,route){
  for(const [key,inst] of loadedThemes){
   if(key!==theme){
    inst.dispose()
    loadedThemes.delete(key)
   }
  }
  if(!Object.hasOwn(factories,theme))return null
  let inst=loadedThemes.get(theme)
  if(!inst){
   inst=factories[theme]()
   loadedThemes.set(theme,inst)
   warmTrack(inst)
  }
  inst.setRoute(route)
  return inst
 }
 return {loadedThemes,activateTheme}
}
